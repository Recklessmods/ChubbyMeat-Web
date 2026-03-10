import { useEffect, useState } from 'react';
import { UserPlus, Check, X, MessageCircle, Users, Loader2, Clock, Search } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Profile, Friend } from '../types/database';
import { useAuth } from '../contexts/AuthContext';
import ProfileView from './ProfileView';
import { emailService } from '../services/emailService';

interface FriendWithProfile extends Friend {
  profile: Profile;
}

interface FriendsProps {
  onStartChat?: (profileId: string) => void;
}

export default function Friends({ onStartChat }: FriendsProps = {}) {
  const [activeTab, setActiveTab] = useState<'friends' | 'requests' | 'pending'>('friends');
  const [friends, setFriends] = useState<FriendWithProfile[]>([]);
  const [requests, setRequests] = useState<FriendWithProfile[]>([]);
  const [pending, setPending] = useState<FriendWithProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Profile[]>([]);
  const [searching, setSearching] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    if (user?.id) {
      loadData();
    }
  }, [activeTab, user?.id]);

  useEffect(() => {
    if (!user?.id) return;

    const channel = supabase
      .channel(`friends-updates:${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'friends',
          filter: `user1_id=eq.${user.id}`,
        },
        () => {
          loadData();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'friends',
          filter: `user2_id=eq.${user.id}`,
        },
        () => {
          loadData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, activeTab]);

  const loadData = async () => {
    if (!user?.id) return;

    setLoading(true);

    try {
      if (activeTab === 'friends') {
        const { data: friendsAsUser1, error: error1 } = await supabase
          .from('friends')
          .select('*')
          .eq('user1_id', user.id)
          .eq('status', 'accepted');

        const { data: friendsAsUser2, error: error2 } = await supabase
          .from('friends')
          .select('*')
          .eq('user2_id', user.id)
          .eq('status', 'accepted');

        if (error1) console.error('Error loading friends (user1):', error1);
        if (error2) console.error('Error loading friends (user2):', error2);

        const allFriendRecords = [
          ...(friendsAsUser1 || []).map(f => ({ ...f, friendId: f.user2_id })),
          ...(friendsAsUser2 || []).map(f => ({ ...f, friendId: f.user1_id }))
        ];

        const friendProfiles = await Promise.all(
          allFriendRecords.map(async (friendRecord) => {
            const { data: profile } = await supabase
              .from('profiles')
              .select('id, username, display_name, avatar_url, is_online, body_type')
              .eq('id', friendRecord.friendId)
              .maybeSingle();

            return profile ? { ...friendRecord, profile } : null;
          })
        );

        setFriends(friendProfiles.filter(Boolean) as any);
      } else if (activeTab === 'requests') {
        const { data: pendingRequests, error } = await supabase
          .from('friends')
          .select('*')
          .eq('user2_id', user.id)
          .eq('status', 'pending');

        if (error) console.error('Error loading requests:', error);

        const requestsWithProfiles = await Promise.all(
          (pendingRequests || []).map(async (request) => {
            const { data: profile } = await supabase
              .from('profiles')
              .select('id, username, display_name, avatar_url, is_online, body_type')
              .eq('id', request.user1_id)
              .maybeSingle();

            return profile ? { ...request, profile } : null;
          })
        );

        setRequests(requestsWithProfiles.filter(Boolean) as any);
      } else if (activeTab === 'pending') {
        const { data: sentRequests, error } = await supabase
          .from('friends')
          .select('*')
          .eq('user1_id', user.id)
          .eq('status', 'pending');

        if (error) console.error('Error loading pending requests:', error);

        const pendingWithProfiles = await Promise.all(
          (sentRequests || []).map(async (request) => {
            const { data: profile } = await supabase
              .from('profiles')
              .select('id, username, display_name, avatar_url, is_online, body_type')
              .eq('id', request.user2_id)
              .maybeSingle();

            return profile ? { ...request, profile } : null;
          })
        );

        setPending(pendingWithProfiles.filter(Boolean) as any);
      }
    } catch (error) {
      console.error('Error in loadData:', error);
    }

    setLoading(false);
  };

  const acceptFriendRequest = async (friendId: string) => {
    const request = requests.find(r => r.id === friendId);

    await supabase
      .from('friends')
      .update({ status: 'accepted' })
      .eq('id', friendId);

    if (request) {
      const { data: myProfile } = await supabase
        .from('profiles')
        .select('display_name, avatar_url')
        .eq('id', user?.id)
        .maybeSingle();

      const { error } = await supabase.from('notifications').insert({
        user_id: request.user1_id,
        type: 'friend_accepted',
        title: 'Friend Request Accepted',
        message: `${myProfile?.display_name || 'Someone'} accepted your friend request!`,
        from_user_id: user?.id,
        from_user_name: myProfile?.display_name || 'Someone',
        from_user_avatar: myProfile?.avatar_url || null,
      });

      if (error) {
        console.error('Notification error:', error);
      }

      emailService.sendFriendAcceptedEmail(
        request.user1_id,
        myProfile?.display_name || 'Someone'
      );
    }

    loadData();
  };

  const rejectFriendRequest = async (friendId: string) => {
    await supabase.from('friends').delete().eq('id', friendId);
    loadData();
  };

  const sendFriendRequest = async (profileId: string) => {
    if (user?.id === profileId) {
      return;
    }

    await supabase.from('friends').insert({
      user1_id: user?.id,
      user2_id: profileId,
      status: 'pending',
    });
    loadData();
  };

  const removeFriend = async (friendshipId: string) => {
    await supabase.from('friends').delete().eq('id', friendshipId);
    loadData();
  };

  const cancelFriendRequest = async (requestId: string) => {
    await supabase.from('friends').delete().eq('id', requestId);
    loadData();
  };

  const searchUsers = async (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    setSearching(true);
    const { data } = await supabase
      .from('profiles')
      .select('id, username, display_name, avatar_url, is_online')
      .or(`username.ilike.%${query}%,display_name.ilike.%${query}%`)
      .neq('id', user?.id)
      .limit(20);

    if (data) {
      setSearchResults(data);
    }
    setSearching(false);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      searchUsers(searchQuery);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const tabs = [
    { id: 'friends', label: 'Friends', icon: Users, count: friends.length },
    { id: 'requests', label: 'Requests', icon: UserPlus, count: requests.length },
    { id: 'pending', label: 'Pending', icon: Clock, count: pending.length },
  ];

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <div className="relative">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-amber-500 via-yellow-500 to-orange-500 opacity-20 animate-ping mx-auto" />
            <div className="absolute inset-0 flex items-center justify-center">
              <Loader2 className="w-12 h-12 animate-spin text-amber-400" />
            </div>
          </div>
          <p className="text-white mt-6 text-lg">Loading friends...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="border-b border-white/10 backdrop-blur-xl bg-gradient-to-br from-white/5 to-white/10">
        <div className="p-4 sm:p-6 space-y-4">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search for users..."
              className="w-full pl-12 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 outline-none transition-all text-white placeholder-slate-500 text-sm"
              aria-label="Search for users"
            />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id as any);
                  setSearchQuery('');
                  setSearchResults([]);
                }}
                className={`flex items-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3 rounded-lg font-semibold text-sm transition-all whitespace-nowrap flex-shrink-0 ${
                  activeTab === tab.id
                    ? 'bg-gradient-to-r from-rose-500 via-fuchsia-500 to-pink-500 text-white shadow-lg shadow-fuchsia-500/50'
                    : 'bg-gradient-to-br from-white/5 to-white/10 hover:from-white/10 hover:to-white/15 text-slate-300 border border-white/10'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="hidden sm:inline">{tab.label}</span>
                {tab.count > 0 && (
                  <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                    activeTab === tab.id
                      ? 'bg-white/20'
                      : 'bg-rose-500 text-white'
                  }`}>
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
        {searchQuery.trim() && (
          <div className="mb-8">
            <h3 className="text-base sm:text-lg font-semibold text-white mb-4">Search Results</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5 mb-8">
              {searching ? (
                <div className="col-span-full text-center py-8">
                  <Loader2 className="w-8 h-8 animate-spin text-rose-400 mx-auto" />
                </div>
              ) : searchResults.length === 0 ? (
                <div className="col-span-full text-center py-8">
                  <Search className="w-12 h-12 mx-auto mb-3 text-slate-600" />
                  <p className="text-white text-sm">No users found</p>
                </div>
              ) : (
                searchResults.map((result) => (
                  <div
                    key={result.id}
                    onClick={() => setSelectedProfileId(result.id)}
                    className="group relative aspect-square rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 overflow-hidden cursor-pointer border-2 border-white/10 hover:border-cyan-500/50 transition-all duration-300"
                  >
                    <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/20 via-blue-500/20 to-teal-500/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    <div className="absolute inset-0 flex flex-col items-center justify-center p-4">
                      <div className="relative mb-3">
                        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-cyan-500 via-blue-500 to-teal-500 flex items-center justify-center text-2xl font-bold overflow-hidden shadow-2xl transform group-hover:scale-110 transition-all duration-300">
                          {result.avatar_url ? (
                            <img src={result.avatar_url} alt={result.display_name} className="w-full h-full object-cover" />
                          ) : (
                            result.display_name.charAt(0)
                          )}
                        </div>
                        {result.is_online && (
                          <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-green-500 rounded-full border-4 border-slate-900 animate-pulse" />
                        )}
                      </div>
                      <h3 className="font-bold text-xs sm:text-sm mb-1 text-center line-clamp-1 group-hover:text-cyan-400 transition-colors duration-300 text-white">
                        {result.display_name}
                      </h3>
                      <p className="text-slate-400 text-xs line-clamp-1">@{result.username}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
        {activeTab === 'friends' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {friends.length === 0 ? (
              <div className="col-span-full text-center py-16">
                <Users className="w-16 h-16 mx-auto mb-4 text-slate-600" />
                <p className="text-slate-400 text-lg mb-2">No friends yet</p>
                <p className="text-slate-500 text-sm">Send friend requests to start building your network</p>
              </div>
            ) : (
              friends.map((friend, index) => (
                <div
                  key={friend.id}
                  onClick={() => setSelectedProfileId(friend.profile.id)}
                  className="group relative aspect-square rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 overflow-hidden cursor-pointer border-2 border-white/10 hover:border-rose-500/50 transition-all duration-500"
                  style={{
                    animation: `fadeInUp 0.6s ease-out ${index * 0.05}s both`
                  }}
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-rose-500/20 via-fuchsia-500/20 to-pink-500/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

                  <div className="absolute inset-0 flex flex-col items-center justify-center p-4">
                    <div className="relative mb-3">
                      <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-rose-500 via-fuchsia-500 to-pink-500 flex items-center justify-center text-2xl font-bold overflow-hidden shadow-2xl transform group-hover:scale-110 group-hover:rotate-6 transition-all duration-500">
                        {friend.profile.avatar_url ? (
                          <img src={friend.profile.avatar_url} alt={friend.profile.display_name} className="w-full h-full object-cover" />
                        ) : (
                          friend.profile.display_name.charAt(0)
                        )}
                      </div>

                      {friend.profile.is_online && (
                        <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-500 rounded-full border-4 border-slate-900 animate-pulse" />
                      )}
                    </div>

                    <h3 className="font-bold text-sm mb-1 text-center line-clamp-1 group-hover:text-rose-400 transition-colors duration-300">
                      {friend.profile.display_name}
                    </h3>
                    <p className="text-slate-400 text-xs line-clamp-1">@{friend.profile.username}</p>
                  </div>

                  <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-slate-900 via-slate-900/95 to-transparent translate-y-full group-hover:translate-y-0 transition-transform duration-300">
                    <div className="flex gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onStartChat?.(friend.profile.id);
                        }}
                        className="flex-1 px-3 py-2 rounded-lg bg-gradient-to-r from-rose-500 to-orange-500 hover:from-rose-600 hover:to-orange-600 transition-all flex items-center justify-center gap-1 text-xs font-semibold"
                      >
                        <MessageCircle className="w-3 h-3" />
                        Chat
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          removeFriend(friend.id);
                        }}
                        className="px-3 py-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-400 transition-all"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <div className="w-2 h-2 bg-rose-500 rounded-full animate-ping" />
                    <div className="w-2 h-2 bg-rose-500 rounded-full absolute top-0 right-0" />
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'requests' && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {requests.length === 0 ? (
              <div className="col-span-full text-center py-16">
                <UserPlus className="w-16 h-16 mx-auto mb-4 text-slate-600" />
                <p className="text-slate-400 text-lg mb-2">No pending requests</p>
                <p className="text-slate-500 text-sm">Friend requests will appear here</p>
              </div>
            ) : (
              requests.map((request, index) => (
                <div
                  key={request.id}
                  onClick={() => setSelectedProfileId(request.profile.id)}
                  className="group relative aspect-square rounded-2xl bg-gradient-to-br from-cyan-900/50 to-blue-900/50 overflow-hidden cursor-pointer border-2 border-cyan-500/30 hover:border-cyan-400 transition-all duration-500"
                  style={{
                    animation: `fadeInUp 0.6s ease-out ${index * 0.05}s both, pulse 2s ease-in-out infinite`
                  }}
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/20 via-blue-500/20 to-teal-500/20 opacity-50 group-hover:opacity-100 transition-opacity duration-500" />

                  <div className="absolute top-2 right-2 w-3 h-3 bg-cyan-400 rounded-full animate-ping" />
                  <div className="absolute top-2 right-2 w-3 h-3 bg-cyan-400 rounded-full" />

                  <div className="absolute inset-0 flex flex-col items-center justify-center p-4">
                    <div className="relative mb-3">
                      <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-cyan-500 via-blue-500 to-teal-500 flex items-center justify-center text-2xl font-bold overflow-hidden shadow-2xl transform group-hover:scale-110 group-hover:-rotate-6 transition-all duration-500">
                        {request.profile.avatar_url ? (
                          <img src={request.profile.avatar_url} alt={request.profile.display_name} className="w-full h-full object-cover" />
                        ) : (
                          request.profile.display_name.charAt(0)
                        )}
                      </div>
                    </div>

                    <h3 className="font-bold text-sm mb-1 text-center line-clamp-1 group-hover:text-cyan-400 transition-colors duration-300">
                      {request.profile.display_name}
                    </h3>
                    <p className="text-slate-400 text-xs line-clamp-1 mb-2">@{request.profile.username}</p>
                    <span className="px-2 py-1 rounded-full bg-cyan-500/30 text-cyan-300 text-xs font-semibold">
                      New Request
                    </span>
                  </div>

                  <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-slate-900 via-slate-900/95 to-transparent translate-y-full group-hover:translate-y-0 transition-transform duration-300">
                    <div className="flex gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          acceptFriendRequest(request.id);
                        }}
                        className="flex-1 px-2 py-2 rounded-lg bg-green-500/30 hover:bg-green-500/50 text-green-300 transition-all flex items-center justify-center gap-1 text-xs font-semibold"
                      >
                        <Check className="w-3 h-3" />
                        Accept
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          rejectFriendRequest(request.id);
                        }}
                        className="px-2 py-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-400 transition-all"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'pending' && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {pending.length === 0 ? (
              <div className="col-span-full text-center py-16">
                <Clock className="w-16 h-16 mx-auto mb-4 text-slate-600" />
                <p className="text-slate-400 text-lg mb-2">No pending requests</p>
                <p className="text-slate-500 text-sm">Friend requests you've sent will appear here</p>
              </div>
            ) : (
              pending.map((request, index) => (
                <div
                  key={request.id}
                  onClick={() => setSelectedProfileId(request.profile.id)}
                  className="group relative aspect-square rounded-2xl bg-gradient-to-br from-amber-900/50 to-orange-900/50 overflow-hidden cursor-pointer border-2 border-amber-500/30 hover:border-amber-400 transition-all duration-500"
                  style={{
                    animation: `fadeInUp 0.6s ease-out ${index * 0.05}s both`
                  }}
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-amber-500/20 via-yellow-500/20 to-orange-500/20 opacity-50 group-hover:opacity-100 transition-opacity duration-500" />

                  <div className="absolute top-2 right-2">
                    <Clock className="w-4 h-4 text-amber-400 animate-pulse" />
                  </div>

                  <div className="absolute inset-0 flex flex-col items-center justify-center p-4">
                    <div className="relative mb-3">
                      <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-amber-500 via-yellow-500 to-orange-500 flex items-center justify-center text-2xl font-bold overflow-hidden shadow-2xl transform group-hover:scale-110 transition-all duration-500 opacity-60 group-hover:opacity-100">
                        {request.profile.avatar_url ? (
                          <img src={request.profile.avatar_url} alt={request.profile.display_name} className="w-full h-full object-cover" />
                        ) : (
                          request.profile.display_name.charAt(0)
                        )}
                      </div>
                    </div>

                    <h3 className="font-bold text-sm mb-1 text-center line-clamp-1 group-hover:text-amber-400 transition-colors duration-300">
                      {request.profile.display_name}
                    </h3>
                    <p className="text-slate-400 text-xs line-clamp-1 mb-2">@{request.profile.username}</p>
                    <span className="px-2 py-1 rounded-full bg-amber-500/30 text-amber-300 text-xs font-semibold">
                      Waiting...
                    </span>
                  </div>

                  <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-slate-900 via-slate-900/95 to-transparent translate-y-full group-hover:translate-y-0 transition-transform duration-300">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        cancelFriendRequest(request.id);
                      }}
                      className="w-full px-3 py-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-400 transition-all flex items-center justify-center gap-1 text-xs font-semibold"
                    >
                      <X className="w-3 h-3" />
                      Cancel
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {selectedProfileId && (
        <ProfileView
          profileId={selectedProfileId}
          onClose={() => setSelectedProfileId(null)}
        />
      )}
    </div>
  );
}
