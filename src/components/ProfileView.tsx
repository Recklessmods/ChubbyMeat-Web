import { useState, useEffect } from 'react';
import { X, MessageCircle, UserPlus, UserMinus, Users, Crown, Star, Settings } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Profile } from '../types/database';
import { useAuth } from '../contexts/AuthContext';

interface ProfileViewProps {
  profileId: string;
  onClose: () => void;
  onMessage?: (profileId: string) => void;
}

interface ProfilePhoto {
  id: string;
  photo_url: string;
  display_order: number;
}

export default function ProfileView({ profileId, onClose, onMessage }: ProfileViewProps) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [photos, setPhotos] = useState<ProfilePhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [friendStatus, setFriendStatus] = useState<'none' | 'pending_sent' | 'pending_received' | 'friends'>('none');
  const { user, profile: currentUserProfile } = useAuth();

  const isOwnProfile = user?.id === profileId;

  useEffect(() => {
    if (isOwnProfile && currentUserProfile) {
      setProfile(currentUserProfile);
      setLoading(false);
    } else {
      loadProfile();
    }
    loadPhotos();
    checkFriendStatus();

    const interval = setInterval(() => {
      if (!isOwnProfile) {
        loadProfile();
      }
      loadPhotos();
    }, 2000);

    return () => clearInterval(interval);
  }, [profileId, isOwnProfile, currentUserProfile]);

  const loadProfile = async () => {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', profileId)
      .maybeSingle();

    if (data) {
      setProfile(data);
    }
    setLoading(false);
  };

  const loadPhotos = async () => {
    const { data } = await supabase
      .from('profile_photos')
      .select('*')
      .eq('user_id', profileId)
      .order('display_order', { ascending: true });

    if (data) {
      setPhotos(data);
    }
  };

  const checkFriendStatus = async () => {
    if (!user?.id) return;

    const { data } = await supabase
      .from('friends')
      .select('*')
      .or(`and(user1_id.eq.${user.id},user2_id.eq.${profileId}),and(user1_id.eq.${profileId},user2_id.eq.${user.id})`)
      .maybeSingle();

    if (!data) {
      setFriendStatus('none');
    } else if (data.status === 'accepted') {
      setFriendStatus('friends');
    } else if (data.user1_id === user.id) {
      setFriendStatus('pending_sent');
    } else {
      setFriendStatus('pending_received');
    }
  };

  const sendFriendRequest = async () => {
    try {
      if (user?.id === profileId) {
        return;
      }

      const { error } = await supabase.from('friends').insert({
        user1_id: user?.id,
        user2_id: profileId,
        status: 'pending',
      });

      if (!error) {
        const { data: myProfile } = await supabase
          .from('profiles')
          .select('display_name, avatar_url')
          .eq('id', user?.id)
          .maybeSingle();

        await supabase.from('notifications').insert({
          user_id: profileId,
          type: 'friend_request',
          title: 'New Friend Request',
          message: `${myProfile?.display_name || 'Someone'} sent you a friend request!`,
          from_user_id: user?.id,
          from_user_name: myProfile?.display_name || 'Someone',
          from_user_avatar: myProfile?.avatar_url || null,
        });

        checkFriendStatus();
      }
    } catch (error) {
      console.error('Error sending friend request:', error);
    }
  };

  const removeFriend = async () => {
    const { data } = await supabase
      .from('friends')
      .select('id')
      .or(`and(user1_id.eq.${user?.id},user2_id.eq.${profileId}),and(user1_id.eq.${profileId},user2_id.eq.${user?.id})`)
      .maybeSingle();

    if (data) {
      await supabase.from('friends').delete().eq('id', data.id);
      checkFriendStatus();
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!profile) {
    return null;
  }

  const joinDate = new Date(profile.created_at).toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
  });

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div
        className="relative w-full max-w-2xl bg-white dark:bg-slate-800 rounded-lg shadow-lg overflow-hidden max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 rounded-lg bg-gray-100 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 transition-all"
        >
          <X className="w-5 h-5 text-gray-900 dark:text-white" />
        </button>

        <div className="h-32 bg-gradient-to-r from-blue-400 to-blue-600" />

        <div className="px-6 pb-6">
          <div className="flex items-end gap-4 -mt-16 mb-6">
            <div className="relative">
              <div className="w-32 h-32 rounded-full border-4 border-white dark:border-slate-800 overflow-hidden bg-gradient-to-br from-blue-400 to-blue-600 shadow-lg">
                {profile.avatar_url ? (
                  <img src={profile.avatar_url} alt={profile.display_name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-5xl font-bold text-white">
                    {profile.display_name.charAt(0).toUpperCase()}
                  </div>
                )}
              </div>
              {profile.activity_status === 'online' && (
                <div className="absolute bottom-0 right-0 w-5 h-5 bg-green-500 rounded-full border-4 border-white dark:border-slate-800" />
              )}
              {profile.activity_status === 'away' && (
                <div className="absolute bottom-0 right-0 w-5 h-5 bg-yellow-500 rounded-full border-4 border-white dark:border-slate-800" />
              )}
              {profile.activity_status === 'idle' && (
                <div className="absolute bottom-0 right-0 w-5 h-5 bg-gray-500 rounded-full border-4 border-white dark:border-slate-800" />
              )}
              {profile.activity_status === 'offline' && (
                <div className="absolute bottom-0 right-0 w-5 h-5 bg-gray-400 rounded-full border-4 border-white dark:border-slate-800" />
              )}
            </div>

            <div className="flex-1 mb-2 min-w-0">
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <h2 className="text-3xl font-bold text-gray-900 dark:text-white truncate">{profile.display_name}</h2>
                {profile.subscription_tier === 'vip' && (
                  <Crown className="w-6 h-6 text-amber-500 flex-shrink-0" />
                )}
                {profile.subscription_tier === 'plus' && (
                  <Star className="w-6 h-6 text-blue-500 flex-shrink-0" />
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-gray-600 dark:text-gray-400 text-sm">@{profile.username}</p>
                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                  profile.activity_status === 'online'
                    ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                    : profile.activity_status === 'away'
                    ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400'
                    : profile.activity_status === 'idle'
                    ? 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
                }`}>
                  {profile.activity_status ? profile.activity_status.charAt(0).toUpperCase() + profile.activity_status.slice(1) : 'Offline'}
                </span>
              </div>
            </div>

            {profile.personality_tags && profile.personality_tags.length > 0 && (
              <div className="flex max-w-full flex-wrap gap-1.5 sm:max-w-xs sm:justify-end">
                {profile.personality_tags.slice(0, 4).map(tag => (
                  <span key={tag} className="inline-block px-2 py-1 text-xs font-medium text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 rounded-full whitespace-nowrap">
                    {tag}
                  </span>
                ))}
                {profile.personality_tags.length > 4 && (
                  <span className="inline-block px-2 py-1 text-xs font-medium text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-slate-700 rounded-full">
                    +{profile.personality_tags.length - 4}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2 mb-6 pb-6 border-b border-gray-200 dark:border-slate-700">
            {profile.age && (
              <span className="px-3 py-1.5 text-sm font-medium text-gray-700 dark:text-slate-300 bg-gray-100 dark:bg-slate-700 rounded-full">
                {profile.age} years old
              </span>
            )}
            <span className="px-3 py-1.5 text-sm font-medium text-gray-700 dark:text-slate-300 bg-gray-100 dark:bg-slate-700 rounded-full">
              Joined {joinDate}
            </span>
            {friendStatus === 'friends' && (
              <span className="px-3 py-1.5 text-sm font-medium text-blue-700 dark:text-blue-400 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center gap-1">
                <Users className="w-3.5 h-3.5" />
                Friends
              </span>
            )}
          </div>

          {profile.bio && (
            <div className="mb-6 pb-6 border-b border-gray-200 dark:border-slate-700">
              <h3 className="text-sm font-semibold text-gray-700 dark:text-slate-300 mb-2 uppercase">About</h3>
              <p className="text-gray-600 dark:text-gray-400 text-sm leading-relaxed">{profile.bio}</p>
            </div>
          )}

          {(profile.job_title || profile.company || profile.education) && (
            <div className="mb-6 pb-6 border-b border-gray-200 dark:border-slate-700">
              <h3 className="text-sm font-semibold text-gray-700 dark:text-slate-300 mb-3 uppercase">Career</h3>
              <div className="space-y-2">
                {profile.job_title && <p className="text-gray-600 dark:text-gray-400 text-sm"><span className="font-medium text-gray-700 dark:text-slate-300">Job:</span> {profile.job_title}</p>}
                {profile.company && <p className="text-gray-600 dark:text-gray-400 text-sm"><span className="font-medium text-gray-700 dark:text-slate-300">Company:</span> {profile.company}</p>}
                {profile.education && <p className="text-gray-600 dark:text-gray-400 text-sm"><span className="font-medium text-gray-700 dark:text-slate-300">Education:</span> {profile.education}</p>}
              </div>
            </div>
          )}

          <div className="mb-6 pb-6 border-b border-gray-200 dark:border-slate-700">
            <h3 className="text-sm font-semibold text-gray-700 dark:text-slate-300 mb-3 uppercase">Photos</h3>
            {photos.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {photos.map(photo => (
                  <div key={photo.id} className="relative">
                    <img
                      src={photo.photo_url}
                      alt="Profile"
                      className="w-full aspect-square rounded-lg object-cover border border-gray-200 dark:border-slate-600"
                    />
                    {photo.display_order === 0 && (
                      <div className="absolute bottom-2 left-2 px-2 py-1 rounded-full bg-blue-500 text-xs text-white font-semibold">
                        Primary
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-center p-6 bg-gray-50 dark:bg-slate-700/50 rounded-lg border border-gray-200 dark:border-slate-600">
                <div className="text-center">
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    <span className="block font-medium mb-1">No photos yet</span>
                    <span className="text-xs">This user hasn't shared any photos</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="mb-6 pb-6 border-b border-gray-200 dark:border-slate-700">
            <h3 className="text-sm font-semibold text-gray-700 dark:text-slate-300 mb-3 uppercase">Badges</h3>
            <div className="flex flex-wrap gap-2">
              <span className="px-3 py-1 text-xs font-medium text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-slate-700 rounded-full">
                Coming Soon
              </span>
            </div>
          </div>


          <div className="flex flex-col gap-2 pt-2 sm:flex-row">
            {!isOwnProfile && friendStatus === 'none' && (
              <button
                onClick={sendFriendRequest}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-500 hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-700 text-white font-medium transition-all"
              >
                <UserPlus className="w-4 h-4" />
                Add Friend
              </button>
            )}

            {!isOwnProfile && friendStatus === 'pending_sent' && (
              <button
                disabled
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-400 font-medium cursor-not-allowed"
              >
                Request Sent
              </button>
            )}

            {!isOwnProfile && onMessage && (
              <button
                onClick={() => {
                  onMessage(profileId);
                  onClose();
                }}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-500 hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-700 text-white font-medium transition-all"
              >
                <MessageCircle className="w-4 h-4" />
                Message
              </button>
            )}

            {friendStatus === 'friends' && (
              <button
                onClick={removeFriend}
                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/30 text-red-600 dark:text-red-400 font-medium transition-all"
              >
                <UserMinus className="w-4 h-4" />
                Unfriend
              </button>
            )}

            {isOwnProfile && (
              <button
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-400 font-medium cursor-not-allowed"
              >
                <Settings className="w-4 h-4" />
                View Profile
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
