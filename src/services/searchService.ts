import { supabase } from '../lib/supabase';

export const searchUsers = async (query: string) => {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, display_name, avatar_url, bio')
    .or(`username.ilike.%${query}%,display_name.ilike.%${query}%`)
    .limit(20);

  return { data, error };
};

export const searchMessages = async (query: string, userId: string) => {
  const { data, error } = await supabase
    .from('messages')
    .select(`
      *,
      sender:profiles!sender_id(username, avatar_url),
      receiver:profiles!receiver_id(username, avatar_url)
    `)
    .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
    .ilike('content', `%${query}%`)
    .order('created_at', { ascending: false })
    .limit(50);

  return { data, error };
};

export const searchGroups = async (query: string) => {
  const { data, error } = await supabase
    .from('group_chats')
    .select('*')
    .or(`name.ilike.%${query}%,description.ilike.%${query}%`)
    .limit(20);

  return { data, error };
};

export const searchEvents = async (query: string) => {
  const { data, error } = await supabase
    .from('events')
    .select('*')
    .or(`title.ilike.%${query}%,description.ilike.%${query}%`)
    .gte('start_time', new Date().toISOString())
    .order('start_time', { ascending: true })
    .limit(20);

  return { data, error };
};
