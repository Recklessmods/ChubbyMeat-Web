import { supabase } from '../lib/supabase';

export const blockUser = async (blockerId: string, blockedId: string) => {
  const { data, error } = await supabase
    .from('user_blocks')
    .insert({
      blocker_id: blockerId,
      blocked_id: blockedId,
    })
    .select()
    .single();

  return { data, error };
};

export const unblockUser = async (blockerId: string, blockedId: string) => {
  const { error } = await supabase
    .from('user_blocks')
    .delete()
    .eq('blocker_id', blockerId)
    .eq('blocked_id', blockedId);

  return { error };
};

export const getBlockedUsers = async (userId: string) => {
  const { data, error } = await supabase
    .from('user_blocks')
    .select(`
      *,
      blocked:profiles!blocked_id(id, username, avatar_url)
    `)
    .eq('blocker_id', userId);

  return { data, error };
};

export const isBlocked = async (userId: string, targetId: string) => {
  const { data } = await supabase
    .from('user_blocks')
    .select('id')
    .or(`and(blocker_id.eq.${userId},blocked_id.eq.${targetId}),and(blocker_id.eq.${targetId},blocked_id.eq.${userId})`)
    .maybeSingle();

  return !!data;
};

export const reportUser = async (reporterId: string, reportedId: string, reason: string, description?: string) => {
  const { data, error } = await supabase
    .from('user_reports')
    .insert({
      reporter_id: reporterId,
      reported_id: reportedId,
      reason,
      description,
    })
    .select()
    .single();

  return { data, error };
};
