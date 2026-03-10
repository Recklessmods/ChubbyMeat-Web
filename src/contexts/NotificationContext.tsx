import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { notificationSoundService } from '../services/notificationSoundService';

interface Notification {
  id: string;
  type: 'friend_request' | 'message' | 'group_message' | 'call_missed' | 'friend_accepted';
  title: string;
  message: string;
  from_user_id?: string;
  from_user_name?: string;
  from_user_avatar?: string;
  group_id?: string;
  created_at: string;
  read: boolean;
}

interface NotificationContextType {
  notifications: Notification[];
  unreadCount: number;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  clearNotification: (id: string) => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within NotificationProvider');
  }
  return context;
};

export const NotificationProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const { addToast } = useToast();

  useEffect(() => {
    if (!user?.id) return;

    loadNotifications();

    const channel = supabase
      .channel(`notifications:${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          loadNotifications();
          const notification = payload.new as Notification;
          showToastNotification(notification);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          loadNotifications();
        }
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }, [user?.id, addToast]);

  const showToastNotification = (notification: Notification) => {
    let toastType: 'success' | 'info' | 'warning' | 'error' = 'success';
    let soundType: 'message' | 'friend_request' | 'call' | 'friend_accepted' | 'default' = 'default';

    if (notification.type === 'friend_request') {
      toastType = 'info';
      soundType = 'friend_request';
    } else if (notification.type === 'message' || notification.type === 'group_message') {
      toastType = 'info';
      soundType = 'message';
    } else if (notification.type === 'call_missed') {
      toastType = 'warning';
      soundType = 'call';
    } else if (notification.type === 'friend_accepted') {
      toastType = 'success';
      soundType = 'friend_accepted';
    }

    notificationSoundService.play(soundType);

    addToast({
      type: toastType,
      title: notification.title,
      message: notification.message,
      duration: 5000,
      sound: false,
    });
  };

  const loadNotifications = async () => {
    if (!user?.id) return;

    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50);

    if (data) {
      setNotifications(data);
    }
  };

  const markAsRead = async (id: string) => {
    await supabase
      .from('notifications')
      .update({ read: true })
      .eq('id', id);

    setNotifications(prev =>
      prev.map(n => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const markAllAsRead = async () => {
    if (!user?.id) return;

    await supabase
      .from('notifications')
      .update({ read: true })
      .eq('user_id', user.id)
      .eq('read', false);

    setNotifications(prev =>
      prev.map(n => ({ ...n, read: true }))
    );
  };

  const clearNotification = async (id: string) => {
    await supabase
      .from('notifications')
      .delete()
      .eq('id', id);

    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        markAsRead,
        markAllAsRead,
        clearNotification,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};
