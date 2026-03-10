import { useState, useEffect } from 'react';
import { BarChart3, Trophy, Flame, MessageCircle, Users, TrendingUp } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface ProfileStatsProps {
  userId: string;
}

interface UserStats {
  friends_count: number;
  posts_count: number;
  followers_count: number;
  profile_completeness: number;
}

export default function ProfileStats({ userId }: ProfileStatsProps) {
  const [stats, setStats] = useState<UserStats | null>(null);
  const [userPoints, setUserPoints] = useState<{ points: number; level: number } | null>(null);
  const [badges, setBadges] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, [userId]);

  const loadStats = async () => {
    try {
      // Load friend count
      const { count: friendsCount } = await supabase
        .from('friends')
        .select('*', { count: 'exact' })
        .eq('status', 'accepted')
        .or(`user1_id.eq.${userId},user2_id.eq.${userId}`);

      // Load posts count
      const { count: postsCount } = await supabase
        .from('meatspace_posts')
        .select('*', { count: 'exact' })
        .eq('user_id', userId);

      // Load followers count
      const { count: followersCount } = await supabase
        .from('user_followers')
        .select('*', { count: 'exact' })
        .eq('following_id', userId);

      // Load profile completeness
      const { data: profileData } = await supabase
        .from('profiles')
        .select('profile_completeness')
        .eq('id', userId)
        .maybeSingle();

      // Load user points
      const { data: pointsData } = await supabase
        .from('user_points')
        .select('points, level')
        .eq('user_id', userId)
        .maybeSingle();

      // Load user badges
      const { data: badgesData } = await supabase
        .from('user_badges')
        .select('badge_id, badges(name, icon_url, description, color)')
        .eq('user_id', userId);

      setStats({
        friends_count: friendsCount || 0,
        posts_count: postsCount || 0,
        followers_count: followersCount || 0,
        profile_completeness: profileData?.profile_completeness || 0,
      });

      if (pointsData) {
        setUserPoints(pointsData);
      }

      if (badgesData) {
        setBadges(badgesData);
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading || !stats) {
    return (
      <div className="p-6 rounded-2xl bg-gradient-to-br from-white/5 to-white/10 border border-white/10 backdrop-blur-sm">
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-white/10 rounded w-1/3" />
          <div className="grid grid-cols-4 gap-4">
            <div className="h-20 bg-white/10 rounded" />
            <div className="h-20 bg-white/10 rounded" />
            <div className="h-20 bg-white/10 rounded" />
            <div className="h-20 bg-white/10 rounded" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Main Stats Grid */}
      <div className="p-6 rounded-2xl bg-gradient-to-br from-white/5 to-white/10 border border-white/10 backdrop-blur-sm">
        <div className="flex items-center gap-2 mb-6">
          <BarChart3 className="w-5 h-5 text-cyan-400" />
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider">Statistics</h3>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            {
              icon: Users,
              label: 'Friends',
              value: stats.friends_count,
              color: 'from-blue-500 to-cyan-500',
              textColor: 'text-blue-300',
            },
            {
              icon: Users,
              label: 'Followers',
              value: stats.followers_count,
              color: 'from-pink-500 to-rose-500',
              textColor: 'text-pink-300',
            },
            {
              icon: MessageCircle,
              label: 'Posts',
              value: stats.posts_count,
              color: 'from-purple-500 to-fuchsia-500',
              textColor: 'text-purple-300',
            },
            {
              icon: TrendingUp,
              label: 'Profile',
              value: `${stats.profile_completeness}%`,
              color: 'from-emerald-500 to-green-500',
              textColor: 'text-emerald-300',
            },
          ].map((stat, idx) => {
            const Icon = stat.icon;
            return (
              <div key={idx} className={`p-4 rounded-xl bg-gradient-to-br ${stat.color}/15 border border-white/10 backdrop-blur-sm`}>
                <Icon className={`w-5 h-5 mb-2 ${stat.textColor}`} />
                <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">{stat.label}</div>
                <div className={`text-2xl font-bold ${stat.textColor}`}>{stat.value}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Points & Level */}
      {userPoints && (
        <div className="p-6 rounded-2xl bg-gradient-to-br from-amber-500/20 to-orange-500/10 border border-amber-500/30 backdrop-blur-sm">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Level</div>
              <div className="text-3xl font-bold text-amber-300">{userPoints.level}</div>
            </div>
            <Flame className="w-12 h-12 text-orange-400" />
            <div className="text-right">
              <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Points</div>
              <div className="text-3xl font-bold text-amber-300">{userPoints.points.toLocaleString()}</div>
            </div>
          </div>

          {/* Level Progress */}
          <div className="mt-4">
            <div className="flex justify-between mb-2">
              <span className="text-xs text-slate-400">Progress to Next Level</span>
              <span className="text-xs font-semibold text-amber-300">
                {Math.floor((userPoints.points % 1000) / 10)}%
              </span>
            </div>
            <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-400 to-orange-500 transition-all duration-500"
                style={{ width: `${Math.min((userPoints.points % 1000) / 10, 100)}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Badges Section */}
      {badges.length > 0 && (
        <div className="p-6 rounded-2xl bg-gradient-to-br from-white/5 to-white/10 border border-white/10 backdrop-blur-sm">
          <div className="flex items-center gap-2 mb-6">
            <Trophy className="w-5 h-5 text-amber-400" />
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider">Achievements</h3>
          </div>

          <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
            {badges.map((badge, idx) => (
              <div key={idx} className="text-center group">
                <div className="relative mb-2">
                  <div className="w-14 h-14 mx-auto rounded-full bg-gradient-to-br from-yellow-400/20 to-amber-500/20 border border-amber-500/30 flex items-center justify-center text-lg group-hover:scale-110 transition-transform">
                    {badge.badges?.icon_url || '🏆'}
                  </div>
                </div>
                <p className="text-xs font-semibold text-slate-300 truncate group-hover:text-white transition-colors">
                  {badge.badges?.name || 'Badge'}
                </p>
                <p className="text-xs text-slate-500 mt-1 hidden group-hover:block absolute z-10 left-0 right-0 text-center bg-slate-950 px-2 py-1 rounded border border-white/10">
                  {badge.badges?.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
