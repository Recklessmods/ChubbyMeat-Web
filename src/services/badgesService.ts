import { supabase } from '../lib/supabase';

export const getBadges = async () => {
  const { data, error } = await supabase
    .from('badges')
    .select('*')
    .order('name');

  return { data, error };
};

export const getUserBadges = async (userId: string) => {
  const { data, error } = await supabase
    .from('user_badges')
    .select(`
      *,
      badge:badges(*)
    `)
    .eq('user_id', userId)
    .order('earned_at', { ascending: false });

  return { data, error };
};

export const awardBadge = async (userId: string, badgeId: string) => {
  const { data, error } = await supabase
    .from('user_badges')
    .insert({
      user_id: userId,
      badge_id: badgeId,
    })
    .select()
    .single();

  return { data, error };
};

export const checkAndAwardBadges = async (userId: string) => {
  const { data: friendCount } = await supabase
    .from('friends')
    .select('id', { count: 'exact' })
    .or(`user1_id.eq.${userId},user2_id.eq.${userId}`)
    .eq('status', 'accepted');

  const { data: badges } = await supabase
    .from('badges')
    .select('*');

  const { data: userBadges } = await supabase
    .from('user_badges')
    .select('badge_id')
    .eq('user_id', userId);

  const earnedBadgeIds = userBadges?.map((ub) => ub.badge_id) || [];

  if (badges) {
    for (const badge of badges) {
      if (earnedBadgeIds.includes(badge.id)) continue;

      const criteria = badge.criteria as any;

      if (criteria.type === 'friend_count' && friendCount && friendCount >= criteria.count) {
        await awardBadge(userId, badge.id);
      }
    }
  }
};
