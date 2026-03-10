import { supabase } from '../lib/supabase';

export const exportUserData = async (userId: string) => {
  const data: any = {
    export_date: new Date().toISOString(),
    user_id: userId,
  };

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();
  data.profile = profile;

  const { data: settings } = await supabase
    .from('user_settings')
    .select('*')
    .eq('user_id', userId)
    .single();
  data.settings = settings;

  const { data: friends } = await supabase
    .from('friends')
    .select('*')
    .or(`user1_id.eq.${userId},user2_id.eq.${userId}`);
  data.friends = friends;

  const { data: messages } = await supabase
    .from('messages')
    .select('*')
    .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
    .order('created_at', { ascending: false })
    .limit(1000);
  data.messages = messages;

  const { data: groups } = await supabase
    .from('group_members')
    .select('group_id')
    .eq('user_id', userId);
  data.groups = groups;

  const { data: stories } = await supabase
    .from('stories')
    .select('*')
    .eq('user_id', userId);
  data.stories = stories;

  const { data: events } = await supabase
    .from('events')
    .select('*')
    .eq('creator_id', userId);
  data.events = events;

  const { data: badges } = await supabase
    .from('user_badges')
    .select(`
      *,
      badge:badges(*)
    `)
    .eq('user_id', userId);
  data.badges = badges;

  const { data: streak } = await supabase
    .from('streaks')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  data.streak = streak;

  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `chubbymeat-data-export-${new Date().toISOString().split('T')[0]}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export const deleteAccount = async (userId: string) => {
  const { error } = await supabase.rpc('delete_user_account', {
    user_id_to_delete: userId,
  });

  if (error) {
    console.error('Error deleting account:', error);
    return { error };
  }

  return { success: true };
};
