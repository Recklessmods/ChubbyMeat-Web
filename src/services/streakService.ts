import { supabase } from '../lib/supabase';

export const updateStreak = async (userId: string) => {
  const { data: existingStreak } = await supabase
    .from('streaks')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  const today = new Date().toISOString().split('T')[0];

  if (!existingStreak) {
    const { data, error } = await supabase
      .from('streaks')
      .insert({
        user_id: userId,
        current_streak: 1,
        longest_streak: 1,
        last_activity_date: today,
      })
      .select()
      .single();

    return { data, error };
  }

  const lastActivityDate = new Date(existingStreak.last_activity_date);
  const todayDate = new Date(today);
  const diffTime = todayDate.getTime() - lastActivityDate.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  let newStreak = existingStreak.current_streak;
  let newLongest = existingStreak.longest_streak;

  if (diffDays === 0) {
    return { data: existingStreak, error: null };
  } else if (diffDays === 1) {
    newStreak += 1;
    newLongest = Math.max(newStreak, newLongest);
  } else {
    newStreak = 1;
  }

  const { data, error } = await supabase
    .from('streaks')
    .update({
      current_streak: newStreak,
      longest_streak: newLongest,
      last_activity_date: today,
    })
    .eq('user_id', userId)
    .select()
    .single();

  return { data, error };
};

export const getStreak = async (userId: string) => {
  const { data, error } = await supabase
    .from('streaks')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  return { data, error };
};
