import { supabase } from '../lib/supabase';

export const createStory = async (userId: string, mediaUrl: string, mediaType: 'image' | 'video', caption?: string) => {
  const { data, error } = await supabase
    .from('stories')
    .insert({
      user_id: userId,
      media_url: mediaUrl,
      media_type: mediaType,
      caption,
    })
    .select()
    .single();

  return { data, error };
};

export const getStories = async (userId: string) => {
  const { data, error } = await supabase
    .from('stories')
    .select(`
      *,
      user:profiles!user_id(username, avatar_url),
      views:story_views(count)
    `)
    .or(`user_id.eq.${userId}`)
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false });

  return { data, error };
};

export const getFriendStories = async () => {
  const { data, error } = await supabase
    .from('stories')
    .select(`
      *,
      user:profiles!user_id(username, avatar_url),
      views:story_views(count)
    `)
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false });

  return { data, error };
};

export const viewStory = async (storyId: string, viewerId: string) => {
  const { data, error } = await supabase
    .from('story_views')
    .insert({
      story_id: storyId,
      viewer_id: viewerId,
    })
    .select()
    .single();

  return { data, error };
};

export const deleteStory = async (storyId: string) => {
  const { error } = await supabase
    .from('stories')
    .delete()
    .eq('id', storyId);

  return { error };
};
