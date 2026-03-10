import { supabase } from '../lib/supabase';

interface EmailNotificationData {
  senderName?: string;
  messagePreview?: string;
  timestamp?: string;
  appUrl?: string;
}

type NotificationType = 'friend_request' | 'message' | 'group_message' | 'friend_accepted' | 'call_missed';

export const emailService = {
  async sendNotification(
    recipientId: string,
    type: NotificationType,
    subject: string,
    data: EmailNotificationData
  ): Promise<boolean> {
    try {
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('email_notifications')
        .eq('id', recipientId)
        .maybeSingle();

      if (profileError || !profile) {
        console.error('Failed to fetch recipient profile:', profileError);
        return false;
      }

      const emailPreferences = profile.email_notifications || {
        friend_requests: true,
        messages: true,
        group_messages: true,
        friend_accepted: true,
        missed_calls: true,
      };

      const preferenceKey = type === 'call_missed' ? 'missed_calls' : type === 'friend_accepted' ? 'friend_accepted' : type === 'friend_request' ? 'friend_requests' : type === 'group_message' ? 'group_messages' : 'messages';

      if (!emailPreferences[preferenceKey]) {
        console.log(`Email notifications disabled for ${type}`);
        return false;
      }

      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

      const response = await fetch(`${supabaseUrl}/functions/v1/send-email`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${supabaseKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          recipientId,
          subject,
          type,
          data: {
            ...data,
            appUrl: window.location.origin,
          },
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to send email notification');
      }

      const result = await response.json();
      console.log('Email sent successfully:', result);
      return true;
    } catch (error) {
      console.error('Error sending email notification:', error);
      return false;
    }
  },

  async sendFriendRequestEmail(recipientId: string, senderName: string) {
    return this.sendNotification(
      recipientId,
      'friend_request',
      `${senderName} sent you a friend request`,
      { senderName }
    );
  },

  async sendFriendAcceptedEmail(recipientId: string, accepterName: string) {
    return this.sendNotification(
      recipientId,
      'friend_accepted',
      `${accepterName} accepted your friend request`,
      { senderName: accepterName }
    );
  },

  async sendMessageEmail(recipientId: string, senderName: string, messagePreview: string) {
    return this.sendNotification(
      recipientId,
      'message',
      `New message from ${senderName}`,
      { senderName, messagePreview }
    );
  },

  async sendMissedCallEmail(recipientId: string, callerName: string) {
    return this.sendNotification(
      recipientId,
      'call_missed',
      `Missed call from ${callerName}`,
      { senderName: callerName }
    );
  },

  async sendGroupMessageEmail(recipientId: string, senderName: string, groupName: string, messagePreview: string) {
    return this.sendNotification(
      recipientId,
      'group_message',
      `New message in ${groupName} from ${senderName}`,
      { senderName, messagePreview }
    );
  },
};
