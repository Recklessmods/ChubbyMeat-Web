import { supabase } from '../lib/supabase';

export const addReaction = async (messageId: string, userId: string, emoji: string, isGroup = false) => {
  const table = isGroup ? 'group_message_reactions' : 'message_reactions';

  const { data, error } = await supabase
    .from(table)
    .insert({
      message_id: messageId,
      user_id: userId,
      emoji,
    })
    .select()
    .single();

  return { data, error };
};

export const removeReaction = async (messageId: string, userId: string, emoji: string, isGroup = false) => {
  const table = isGroup ? 'group_message_reactions' : 'message_reactions';

  const { error } = await supabase
    .from(table)
    .delete()
    .eq('message_id', messageId)
    .eq('user_id', userId)
    .eq('emoji', emoji);

  return { error };
};

export const getReactions = async (messageId: string, isGroup = false) => {
  const table = isGroup ? 'group_message_reactions' : 'message_reactions';

  const { data, error } = await supabase
    .from(table)
    .select('*')
    .eq('message_id', messageId);

  return { data, error };
};
