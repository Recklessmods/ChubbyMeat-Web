import { useState, useEffect } from 'react';
import { Bell, UserPlus, Award, Calendar, MapPin, Image } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface Activity {
  id: string;
  user_id: string;
  actor_id: string;
  activity_type: string;
  reference_id: string;
  content: any;
  created_at: string;
  actor: {
    username: string;
    avatar_url: string;
  };
}

const activityIcons = {
  friend_request: UserPlus,
  friend_accept: UserPlus,
  new_story: Image,
  badge_earned: Award,
  event_invite: Calendar,
  check_in: MapPin,
};

const activityMessages = {
  friend_request: 'sent you a friend request',
  friend_accept: 'accepted your friend request',
  new_story: 'posted a new story',
  badge_earned: 'earned a badge',
  event_invite: 'invited you to an event',
  check_in: 'checked in nearby',
};

export default function ActivityFeed() {
  const { user } = useAuth();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadActivities();
      subscribeToActivities();
    }
  }, [user]);

  const loadActivities = async () => {
    if (!user) return;

    const { data } = await supabase
      .from('activity_feed')
      .select(`
        *,
        actor:profiles!actor_id(username, avatar_url)
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50);

    if (data) {
      setActivities(data as any);
    }
    setLoading(false);
  };

  const subscribeToActivities = () => {
    if (!user) return;

    const channel = supabase
      .channel('activity_feed')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'activity_feed',
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          loadActivities();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-rose-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900">
      <div className="max-w-3xl mx-auto p-6">
        <h1 className="text-3xl font-bold text-white mb-8 flex items-center gap-3">
          <Bell className="w-8 h-8" />
          Activity Feed
        </h1>

        {activities.length === 0 ? (
          <div className="text-center py-12">
            <Bell className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <p className="text-slate-500 text-lg">No recent activity</p>
            <p className="text-gray-600 text-sm mt-2">
              When friends interact with you, their activity will appear here
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {activities.map((activity) => {
              const Icon = activityIcons[activity.activity_type as keyof typeof activityIcons] || Bell;
              const message = activityMessages[activity.activity_type as keyof typeof activityMessages] || 'had an activity';

              return (
                <div
                  key={activity.id}
                  className="bg-slate-800 rounded-lg p-4 flex items-start gap-4 hover:bg-gray-750 transition-colors"
                >
                  <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
                    <Icon className="w-6 h-6 text-white" />
                  </div>

                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-1">
                      <img
                        src={activity.actor.avatar_url || `https://ui-avatars.com/api/?name=${activity.actor.username}`}
                        alt={activity.actor.username}
                        className="w-8 h-8 rounded-full"
                      />
                      <div>
                        <span className="font-medium text-white">{activity.actor.username}</span>
                        <span className="text-gray-400 ml-2">{message}</span>
                      </div>
                    </div>

                    {activity.content && (
                      <div className="text-slate-500 text-sm mt-2">
                        {JSON.stringify(activity.content)}
                      </div>
                    )}

                    <div className="text-gray-600 text-xs mt-2">
                      {new Date(activity.created_at).toLocaleString()}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
