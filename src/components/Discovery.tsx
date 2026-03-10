import { useEffect, useState } from 'react';
import { MapPin, MessageCircle, UserPlus, Loader2, Navigation, AlertCircle, Filter } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Profile } from '../types/database';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import ProfileView from './ProfileView';
import { emailService } from '../services/emailService';
import { PERSONALITY_TAGS } from '../constants';
import { TIMING_CONFIG } from '../config/timing';

interface ProfileWithDistance extends Profile {
  distance?: number;
  isOnline?: boolean;
}

interface DiscoveryProps {
  onStartConversation: (profileId: string) => void;
}

export default function Discovery({ onStartConversation }: DiscoveryProps) {
  const [profiles, setProfiles] = useState<ProfileWithDistance[]>([]);
  const [loading, setLoading] = useState(true);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lon: number } | null>(null);
  const [sortBy, setSortBy] = useState<'distance' | 'online'>('distance');
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [onlineFilter, setOnlineFilter] = useState(false);
  const { user, profile: currentUserProfile } = useAuth();
  const { addToast } = useToast();

  useEffect(() => {
    if (user?.id) {
      requestLocation();
    }
  }, [user?.id]);

  useEffect(() => {
    if (currentUserProfile && profiles.length > 0) {
      loadProfiles(userLocation?.lat, userLocation?.lon);
    }
  }, [currentUserProfile?.avatar_url]);

  const requestLocation = () => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation not supported by your browser');
      loadProfilesWithoutLocation();
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setUserLocation({ lat: latitude, lon: longitude });

        // Update user's location in database
        await supabase
          .from('profiles')
          .update({
            latitude,
            longitude,
            location_updated_at: new Date().toISOString(),
            last_seen: new Date().toISOString(),
          })
          .eq('id', user?.id);

        loadProfiles(latitude, longitude);
      },
      (error) => {
        setLocationError('Enable location to see nearby people');
        loadProfilesWithoutLocation();
      }
    );
  };

  const loadProfiles = async (lat?: number, lon?: number) => {
    setLoading(true);

    // Get all profiles except current user
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .neq('id', user?.id || '')
      .order('last_seen', { ascending: false });

    if (!data) {
      setLoading(false);
      return;
    }

    // Calculate distances and online status
    const profilesWithData: ProfileWithDistance[] = data.map((profile) => {
      let distance: number | undefined;

      // Calculate distance if both users share location
      if (
        lat &&
        lon &&
        profile.latitude &&
        profile.longitude &&
        profile.location_sharing
      ) {
        distance = calculateDistance(
          lat,
          lon,
          Number(profile.latitude),
          Number(profile.longitude)
        );
      }

      // Check if online (active within last 5 minutes)
      const lastSeen = profile.last_seen ? new Date(profile.last_seen) : null;
      const isOnline = lastSeen
        ? Date.now() - lastSeen.getTime() < TIMING_CONFIG.ONLINE_STATUS_TIMEOUT
        : false;

      return {
        ...profile,
        distance,
        isOnline,
      };
    });

    // Filter profiles
    let filtered = profilesWithData;

    if (onlineFilter) {
      filtered = filtered.filter(p => p.isOnline);
    }

    if (selectedTags.length > 0) {
      filtered = filtered.filter(p => {
        if (!p.personality_tags) return false;
        return selectedTags.some(tag => p.personality_tags?.includes(tag));
      });
    }

    // Replace current user's profile with latest from auth context to ensure avatar is up-to-date
    if (currentUserProfile) {
      filtered = filtered.map(p =>
        p.id === user?.id ? { ...currentUserProfile, distance: p.distance, isOnline: p.isOnline } : p
      );
    }

    // Sort profiles
    const sorted = [...filtered].sort((a, b) => {
      if (sortBy === 'distance') {
        if (a.distance === undefined) return 1;
        if (b.distance === undefined) return -1;
        return a.distance - b.distance;
      } else {
        if (a.isOnline && !b.isOnline) return -1;
        if (!a.isOnline && b.isOnline) return 1;
        return 0;
      }
    });

    setProfiles(sorted);
    setLoading(false);
  };

  const loadProfilesWithoutLocation = async () => {
    setLoading(true);

    const { data } = await supabase
      .from('profiles')
      .select('*')
      .neq('id', user?.id || '')
      .order('last_seen', { ascending: false })
      .limit(50);

    if (!data) {
      setLoading(false);
      return;
    }

    const profilesWithData: ProfileWithDistance[] = data.map((profile) => {
      const lastSeen = profile.last_seen ? new Date(profile.last_seen) : null;
      const isOnline = lastSeen
        ? Date.now() - lastSeen.getTime() < TIMING_CONFIG.ONLINE_STATUS_TIMEOUT
        : false;

      return {
        ...profile,
        isOnline,
      };
    });

    setProfiles(profilesWithData);
    setLoading(false);
  };

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371; // Earth's radius in km
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const toRad = (deg: number): number => {
    return deg * (Math.PI / 180);
  };

  const formatDistance = (km?: number): string => {
    if (km === undefined) return 'Location off';
    if (km < 1) return `${Math.round(km * 1000)}m away`;
    if (km < 10) return `${km.toFixed(1)}km away`;
    return `${Math.round(km)}km away`;
  };

  const sendFriendRequest = async (toUserId: string) => {
    try {
      if (user?.id === toUserId) {
        return;
      }

      // Check if request already exists
      const { data: existing } = await supabase
        .from('friends')
        .select('*')
        .or(`and(user1_id.eq.${user?.id},user2_id.eq.${toUserId}),and(user1_id.eq.${toUserId},user2_id.eq.${user?.id})`)
        .maybeSingle();

      if (existing) {
        if (existing.status === 'accepted') {
          return;
        }
        if (existing.status === 'pending') {
          return;
        }
        return;
      }

      const { error: friendError } = await supabase.from('friends').insert({
        user1_id: user?.id,
        user2_id: toUserId,
        status: 'pending',
      });

      if (friendError) {
        console.error('Friend insert error:', friendError);
        throw friendError;
      }

      const { data: myProfile } = await supabase
        .from('profiles')
        .select('display_name, avatar_url')
        .eq('id', user?.id)
        .maybeSingle();

      const { error: notifError } = await supabase.from('notifications').insert({
        user_id: toUserId,
        type: 'friend_request',
        title: 'New Friend Request',
        message: `${myProfile?.display_name || 'Someone'} sent you a friend request!`,
        from_user_id: user?.id,
        from_user_name: myProfile?.display_name || 'Someone',
        from_user_avatar: myProfile?.avatar_url || null,
      });

      if (notifError) {
        console.error('Notification insert error:', notifError);
      }

      emailService.sendFriendRequestEmail(
        toUserId,
        myProfile?.display_name || 'Someone'
      );

      addToast({
        type: 'success',
        title: 'Friend request sent!',
        duration: 3000,
      });
    } catch (error) {
      console.error('Error sending friend request:', error);
      addToast({
        type: 'error',
        title: 'Failed to send friend request',
        duration: 3000,
      });
    }
  };

  const enableLocation = async () => {
    await supabase
      .from('profiles')
      .update({ location_sharing: true })
      .eq('id', user?.id);
    requestLocation();
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-16 h-16 animate-spin mx-auto mb-4 text-cyan-400" />
          <p className="text-white text-lg">Finding people nearby...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-auto">
      <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
        {locationError && (
          <div className="mb-6 p-5 sm:p-6 rounded-2xl bg-cyan-50 dark:bg-cyan-900/20 border border-cyan-200 dark:border-cyan-800 backdrop-blur-lg">
            <div className="flex items-start gap-4">
              <AlertCircle className="w-5 h-5 text-cyan-600 dark:text-cyan-400 flex-shrink-0 mt-1" />
              <div className="flex-1">
                <h3 className="font-semibold text-base mb-2 text-gray-900 dark:text-white">Location Disabled</h3>
                <p className="text-gray-700 dark:text-gray-300 text-sm mb-4">
                  Enable location sharing to see how far away people are and be discovered by others nearby.
                </p>
                {!currentUserProfile?.location_sharing && (
                  <button
                    onClick={enableLocation}
                    className="px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 font-semibold text-sm transition-all flex items-center gap-2 shadow-lg shadow-cyan-500/30 text-white"
                  >
                    <Navigation className="w-4 h-4" />
                    Enable Location
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="mb-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <Filter className="w-5 h-5 text-gray-500 dark:text-gray-400 flex-shrink-0" />
              <span className="text-gray-600 dark:text-gray-400 text-sm whitespace-nowrap">Sort by:</span>
              <button
                onClick={() => {
                  setSortBy('distance');
                  if (userLocation) {
                    loadProfiles(userLocation.lat, userLocation.lon);
                  }
                }}
                className={`px-3 py-2 rounded-lg font-medium text-sm transition-all ${
                  sortBy === 'distance'
                    ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-white shadow-lg shadow-cyan-500/30'
                    : 'bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700'
                }`}
              >
                Distance
              </button>
              <button
                onClick={() => {
                  setSortBy('online');
                  if (userLocation) {
                    loadProfiles(userLocation.lat, userLocation.lon);
                  } else {
                    loadProfilesWithoutLocation();
                  }
                }}
                className={`px-3 py-2 rounded-lg font-medium text-sm transition-all ${
                  sortBy === 'online'
                    ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-white shadow-lg shadow-cyan-500/30'
                    : 'bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700'
                }`}
              >
                Online
              </button>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="px-3 py-2 rounded-lg bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 font-medium text-sm transition-all"
              >
                {showFilters ? 'Hide' : 'Show'} Filters
              </button>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {profiles.length}
              </div>
            </div>
          </div>

          {showFilters && (
            <div className="p-4 rounded-lg bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-3">Personality Tags</label>
                <div className="flex flex-wrap gap-2">
                  {PERSONALITY_TAGS.map(tag => (
                    <button
                      key={tag}
                      onClick={() => {
                        setSelectedTags(prev =>
                          prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
                        );
                      }}
                      className={`px-3 py-2 rounded-full font-medium text-sm transition-all ${
                        selectedTags.includes(tag)
                          ? 'bg-gradient-to-r from-fuchsia-500 to-pink-500 text-white'
                          : 'bg-gray-200 dark:bg-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-slate-600'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-3 pt-3 border-t border-gray-200 dark:border-slate-700">
                <input
                  type="checkbox"
                  id="onlineOnly"
                  checked={onlineFilter}
                  onChange={(e) => setOnlineFilter(e.target.checked)}
                  className="w-4 h-4 rounded"
                  aria-label="Filter to show only online users"
                />
                <label htmlFor="onlineOnly" className="text-gray-900 dark:text-white font-medium text-sm cursor-pointer">
                  Online now
                </label>
              </div>
            </div>
          )}
        </div>

        {profiles.length === 0 ? (
          <div className="text-center py-20">
            <MapPin className="w-16 h-16 mx-auto mb-4 text-gray-400 dark:text-gray-600" />
            <p className="text-gray-900 dark:text-white text-lg font-medium mb-2">No one nearby</p>
            <p className="text-gray-600 dark:text-gray-400 text-sm">Check back later for new members</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
            {profiles.map((profile) => (
              <div
                key={profile.id}
                onClick={() => setSelectedProfileId(profile.id)}
                className="group relative rounded-2xl overflow-hidden bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 hover:border-cyan-500 dark:hover:border-cyan-500 transition-all duration-300 cursor-pointer shadow-sm dark:shadow-lg"
              >
                <div className="aspect-square bg-gradient-to-br from-gray-100 dark:from-slate-800 to-gray-200 dark:to-slate-900 relative">
                  {profile.avatar_url ? (
                    <img
                      src={profile.avatar_url}
                      alt={profile.display_name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-5xl font-bold text-gray-300 dark:text-slate-600">
                      {profile.display_name.charAt(0)}
                    </div>
                  )}

                  {profile.isOnline && (
                    <div className="absolute top-3 right-3">
                      <div className="w-4 h-4 bg-green-500 rounded-full border-2 border-white shadow-lg" />
                    </div>
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />

                  <div className="absolute bottom-0 left-0 right-0 p-4">
                    <h3 className="font-bold text-sm text-white truncate">
                      {profile.display_name}
                      {profile.age && <span className="font-normal text-gray-200">, {profile.age}</span>}
                    </h3>
                    <div className="flex items-center gap-1 text-xs text-gray-200 mt-1">
                      <MapPin className="w-3 h-3 flex-shrink-0" />
                      <span className="truncate">{formatDistance(profile.distance)}</span>
                    </div>
                  </div>
                </div>

                <div className="absolute inset-0 bg-black/60 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3 pointer-events-none rounded-2xl">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      sendFriendRequest(profile.id);
                    }}
                    className="p-3 rounded-full bg-gradient-to-br from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 transition-all shadow-lg shadow-cyan-500/30 pointer-events-auto text-white"
                    aria-label="Send friend request"
                  >
                    <UserPlus className="w-5 h-5" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onStartConversation(profile.id);
                    }}
                    className="p-3 rounded-full bg-gradient-to-br from-white/20 to-white/10 hover:from-white/30 hover:to-white/20 transition-all border border-white/20 pointer-events-auto text-white"
                    aria-label="Send message"
                  >
                    <MessageCircle className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedProfileId && (
        <ProfileView
          profileId={selectedProfileId}
          onClose={() => setSelectedProfileId(null)}
          onMessage={onStartConversation}
        />
      )}
    </div>
  );
}
