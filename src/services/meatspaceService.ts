import { supabase } from '../lib/supabase';
import { MeatspacePost, UserPoints, UserBadge } from '../types/database';

const REACTION_TYPES = {
  hot: { emoji: '🔥', label: 'Hot', points: 1 },
  bearHug: { emoji: '🐻', label: 'Bear Hug', points: 1 },
  love: { emoji: '❤️', label: 'Love', points: 1 },
  bellyLove: { emoji: '🍔', label: 'Belly Love', points: 1 },
};

const BADGES = [
  {
    id: 'trending_creator',
    name: 'Trending Creator',
    icon: '🔥',
    description: 'Reached 100 reactions',
    threshold: 100,
  },
  {
    id: 'bear_legend',
    name: 'Bear Legend',
    icon: '🐻',
    description: 'Got 50 Bear Hug reactions',
    threshold: 50,
  },
  {
    id: 'photo_master',
    name: 'Photo Master',
    icon: '📸',
    description: 'Posted 10 photos',
    threshold: 10,
  },
  {
    id: 'video_star',
    name: 'Video Star',
    icon: '🎥',
    description: 'Posted 5 videos',
    threshold: 5,
  },
  {
    id: 'meatspace_vip',
    name: 'MeatSpace VIP',
    icon: '⭐',
    description: 'Reached 500 points',
    threshold: 500,
  },
  {
    id: 'daily_warrior',
    name: 'Daily Warrior',
    icon: '⚔️',
    description: 'Uploaded for 7 consecutive days',
    threshold: 7,
  },
  {
    id: 'bellylover',
    name: 'Belly Lover',
    icon: '🍔',
    description: 'Received 50 Belly Love reactions',
    threshold: 50,
  },
];

export const meatspaceService = {
  // Points Management
  async addPoints(userId: string, points: number, reason: string) {
    try {
      const { data: existingPoints } = await supabase
        .from('user_points')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();

      if (!existingPoints) {
        await supabase.from('user_points').insert({
          user_id: userId,
          total_points: points,
          level: Math.floor(points / 100) + 1,
        });
      } else {
        const newTotal = existingPoints.total_points + points;
        const newLevel = Math.floor(newTotal / 100) + 1;

        await supabase
          .from('user_points')
          .update({
            total_points: newTotal,
            level: newLevel,
            updated_at: new Date().toISOString(),
          })
          .eq('user_id', userId);

        // Check for badge unlocks
        await this.checkBadgeUnlocks(userId);
      }
    } catch (error) {
      console.error('Error adding points:', error);
    }
  },

  async getUserPoints(userId: string): Promise<UserPoints | null> {
    const { data } = await supabase
      .from('user_points')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    return data;
  },

  // Leaderboards
  async getLeaderboard(period: 'day' | 'week' | 'all') {
    const now = new Date();
    let startDate = new Date();

    if (period === 'day') {
      startDate.setDate(now.getDate() - 1);
    } else if (period === 'week') {
      startDate.setDate(now.getDate() - 7);
    }

    let query = supabase
      .from('user_points')
      .select('user_id, total_points, level, profiles(display_name, avatar_url)')
      .order('total_points', { ascending: false })
      .limit(10);

    const { data } = await query;

    if (period === 'all') {
      return data;
    }

    // For day/week, we'd need to track points by date in a separate table
    // For now, return all-time leaderboard
    return data;
  },

  // Badges
  async checkBadgeUnlocks(userId: string) {
    try {
      const userPoints = await this.getUserPoints(userId);
      if (!userPoints) return;

      const userPosts = await supabase
        .from('meatspace_posts')
        .select('*')
        .eq('user_id', userId);

      const totalReactions = await supabase
        .from('meatspace_reactions')
        .select('reaction_type')
        .eq('post_id', userId);

      const userBadges = await supabase
        .from('user_badges')
        .select('badge_id')
        .eq('user_id', userId);

      const unlockedBadgeIds = userBadges.data?.map(b => b.badge_id) || [];

      for (const badge of BADGES) {
        if (unlockedBadgeIds.includes(badge.id)) continue;

        let shouldUnlock = false;

        if (badge.id === 'trending_creator') {
          shouldUnlock = userPoints.total_points >= 100;
        } else if (badge.id === 'photo_master') {
          shouldUnlock = (userPosts.data?.length || 0) >= 10;
        } else if (badge.id === 'meatspace_vip') {
          shouldUnlock = userPoints.total_points >= 500;
        }

        if (shouldUnlock) {
          await supabase.from('user_badges').insert({
            user_id: userId,
            badge_id: badge.id,
            badge_name: badge.name,
            badge_icon: badge.icon,
          });
        }
      }
    } catch (error) {
      console.error('Error checking badges:', error);
    }
  },

  async getUserBadges(userId: string): Promise<UserBadge[]> {
    const { data } = await supabase
      .from('user_badges')
      .select('*')
      .eq('user_id', userId)
      .order('unlocked_at', { ascending: false });

    return data || [];
  },

  // Reactions
  async addReaction(postId: string, userId: string, reactionType: string) {
    try {
      await supabase.from('meatspace_reactions').insert({
        post_id: postId,
        user_id: userId,
        reaction_type: reactionType,
      });

      // Add points for post author
      const { data: post } = await supabase
        .from('meatspace_posts')
        .select('user_id')
        .eq('id', postId)
        .maybeSingle();

      if (post && post.user_id !== userId) {
        const points = REACTION_TYPES[reactionType as keyof typeof REACTION_TYPES]?.points || 1;
        await this.addPoints(post.user_id, points, `Received ${reactionType} reaction`);
      }
    } catch (error) {
      console.error('Error adding reaction:', error);
    }
  },

  async removeReaction(postId: string, userId: string, reactionType: string) {
    try {
      await supabase
        .from('meatspace_reactions')
        .delete()
        .eq('post_id', postId)
        .eq('user_id', userId)
        .eq('reaction_type', reactionType);
    } catch (error) {
      console.error('Error removing reaction:', error);
    }
  },

  async getPostReactions(postId: string) {
    const { data } = await supabase
      .from('meatspace_reactions')
      .select('*')
      .eq('post_id', postId);

    const counts: Record<string, number> = {};
    (data || []).forEach(reaction => {
      counts[reaction.reaction_type] = (counts[reaction.reaction_type] || 0) + 1;
    });

    return counts;
  },

  // Posts
  async createPost(userId: string, content: string, mediaUrl?: string, mediaType?: string) {
    try {
      const { data: newPost } = await supabase
        .from('meatspace_posts')
        .insert({
          user_id: userId,
          content,
          media_url: mediaUrl || '',
          media_type: mediaType || 'image',
        })
        .select()
        .maybeSingle();

      if (newPost) {
        // Award points for posting
        await this.addPoints(userId, 5, 'Posted content');

        // Check daily upload bonus
        await this.claimDailyUploadBonus(userId);
      }

      return newPost;
    } catch (error) {
      console.error('Error creating post:', error);
      return null;
    }
  },

  async getPosts(limit = 20, offset = 0) {
    const { data } = await supabase
      .from('meatspace_posts')
      .select(
        `
        *,
        profiles(id, display_name, avatar_url)
      `
      )
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    return data;
  },

  async getTrendingPosts(period: 'day' | 'week' | 'all' = 'week') {
    const now = new Date();
    let startDate = new Date();

    if (period === 'day') {
      startDate.setDate(now.getDate() - 1);
    } else if (period === 'week') {
      startDate.setDate(now.getDate() - 7);
    }

    const { data } = await supabase
      .from('meatspace_posts')
      .select(
        `
        *,
        profiles(id, display_name, avatar_url)
      `
      )
      .gte('created_at', startDate.toISOString())
      .order('reaction_count', { ascending: false })
      .limit(10);

    return data;
  },

  // Daily Rewards
  async claimDailyUploadBonus(userId: string) {
    try {
      const today = new Date().toISOString().split('T')[0];

      const { data: existing } = await supabase
        .from('daily_upload_rewards')
        .select('*')
        .eq('user_id', userId)
        .eq('reward_date', today)
        .maybeSingle();

      if (!existing) {
        await supabase.from('daily_upload_rewards').insert({
          user_id: userId,
          reward_date: today,
          claimed: true,
          claimed_at: new Date().toISOString(),
        });

        // Award bonus points
        await this.addPoints(userId, 10, 'Daily upload bonus');
      }
    } catch (error) {
      console.error('Error claiming daily bonus:', error);
    }
  },

  // Followers
  async followUser(followerId: string, followingId: string) {
    try {
      await supabase.from('user_followers').insert({
        follower_id: followerId,
        following_id: followingId,
      });
    } catch (error) {
      console.error('Error following user:', error);
    }
  },

  async unfollowUser(followerId: string, followingId: string) {
    try {
      await supabase
        .from('user_followers')
        .delete()
        .eq('follower_id', followerId)
        .eq('following_id', followingId);
    } catch (error) {
      console.error('Error unfollowing user:', error);
    }
  },

  async getFollowers(userId: string) {
    const { data } = await supabase
      .from('user_followers')
      .select('follower_id, profiles(id, display_name, avatar_url)')
      .eq('following_id', userId);

    return data || [];
  },

  async getFollowing(userId: string) {
    const { data } = await supabase
      .from('user_followers')
      .select('following_id, profiles(id, display_name, avatar_url)')
      .eq('follower_id', userId);

    return data || [];
  },

  async isFollowing(followerId: string, followingId: string) {
    const { data } = await supabase
      .from('user_followers')
      .select('*')
      .eq('follower_id', followerId)
      .eq('following_id', followingId)
      .maybeSingle();

    return !!data;
  },

  // Get Featured Creators
  async getFeaturedCreators(limit = 5) {
    const { data } = await supabase
      .from('user_points')
      .select(
        `
        user_id,
        total_points,
        level,
        profiles(id, display_name, avatar_url)
      `
      )
      .order('total_points', { ascending: false })
      .limit(limit);

    return data || [];
  },

  // Helper
  getReactionTypes() {
    return REACTION_TYPES;
  },

  getBadges() {
    return BADGES;
  },
};
