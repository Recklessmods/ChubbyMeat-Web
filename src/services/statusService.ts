import { supabase } from '../lib/supabase';

export type ActivityStatus = 'online' | 'away' | 'idle' | 'offline';

let inactivityTimer: NodeJS.Timeout | null = null;
let statusUpdateTimer: NodeJS.Timeout | null = null;
let lastActivityTime = Date.now();

const updateStatus = async (userId: string, status: ActivityStatus) => {
  try {
    const { error } = await supabase
      .from('profiles')
      .update({
        activity_status: status,
        last_seen: new Date().toISOString(),
      })
      .eq('id', userId);

    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Failed to update status:', error);
    return false;
  }
};

const startActivityTracking = (userId: string) => {
  const handleActivity = () => {
    lastActivityTime = Date.now();
    updateStatus(userId, 'online');

    if (inactivityTimer) clearTimeout(inactivityTimer);

    inactivityTimer = setTimeout(() => {
      updateStatus(userId, 'away');
    }, 5 * 60 * 1000);
  };

  const events = ['mousedown', 'keydown', 'scroll', 'touchstart', 'click'];
  events.forEach((event) => {
    document.addEventListener(event, handleActivity, true);
  });

  statusUpdateTimer = setInterval(() => {
    const inactiveTime = Date.now() - lastActivityTime;
    if (inactiveTime > 15 * 60 * 1000) {
      updateStatus(userId, 'idle');
    } else if (inactiveTime > 5 * 60 * 1000) {
      updateStatus(userId, 'away');
    } else {
      updateStatus(userId, 'online');
    }
  }, 2 * 60 * 1000);

  const handleVisibilityChange = () => {
    if (document.hidden) {
      updateStatus(userId, 'away');
    } else {
      updateStatus(userId, 'online');
    }
  };

  document.addEventListener('visibilitychange', handleVisibilityChange);

  window.addEventListener('beforeunload', () => {
    statusService.stopPresence(userId);
  });
};

export const statusService = {
  async updateStatus(userId: string, status: ActivityStatus) {
    return updateStatus(userId, status);
  },

  async getStatus(userId: string): Promise<ActivityStatus | null> {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('activity_status')
        .eq('id', userId)
        .maybeSingle();

      if (error) throw error;
      return data?.activity_status || 'offline';
    } catch (error) {
      console.error('Failed to get status:', error);
      return null;
    }
  },

  initializePresence(userId: string) {
    updateStatus(userId, 'online');
    startActivityTracking(userId);
  },

  stopPresence(userId: string) {
    if (inactivityTimer) clearTimeout(inactivityTimer);
    if (statusUpdateTimer) clearInterval(statusUpdateTimer);
    updateStatus(userId, 'offline');
  },
};
