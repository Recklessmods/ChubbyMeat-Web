export interface Profile {
  id: string;
  username: string;
  display_name: string;
  bio: string;
  age: number | null;
  location: string;
  avatar_url: string;
  body_type: string;
  looking_for: string[];
  interests: string[];
  is_online: boolean;
  last_seen: string;
  subscription_tier: 'free' | 'premium' | 'vip';
  belly_size?: number;
  beard_level?: number;
  hairiness?: number;
  thickness?: number;
  personality_tags?: string[];
  activity_status?: 'online' | 'away' | 'idle' | 'offline';
  created_at: string;
  updated_at: string;
}

export interface Like {
  id: string;
  from_user_id: string;
  to_user_id: string;
  created_at: string;
}

export interface Match {
  id: string;
  user1_id: string;
  user2_id: string;
  created_at: string;
}

export interface Friend {
  id: string;
  user1_id: string;
  user2_id: string;
  status: 'pending' | 'accepted' | 'blocked';
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  is_read: boolean;
  read_by?: string[];
  reactions?: Record<string, number>;
  created_at: string;
}

export interface UserSettings {
  user_id: string;
  notifications_enabled: boolean;
  show_online_status: boolean;
  show_age: boolean;
  show_location: boolean;
  distance_preference: number;
  age_min: number;
  age_max: number;
  email_notifications: boolean;
  push_notifications: boolean;
  privacy_mode: 'public' | 'friends' | 'private';
  theme: 'light' | 'dark' | 'auto';
  updated_at: string;
}

export interface Subscription {
  id: string;
  user_id: string;
  tier: 'free' | 'premium' | 'vip';
  status: 'active' | 'canceled' | 'expired';
  started_at: string;
  expires_at: string | null;
  auto_renew: boolean;
  created_at: string;
  updated_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  type: 'friend_request' | 'message' | 'call_missed' | 'friend_accepted';
  title: string;
  message: string;
  from_user_id?: string;
  from_user_name?: string;
  from_user_avatar?: string;
  read: boolean;
  created_at: string;
}

export interface MeatspacePost {
  id: string;
  user_id: string;
  content: string;
  media_url: string;
  media_type: 'image' | 'video' | 'gif';
  reaction_count: number;
  comment_count: number;
  created_at: string;
  updated_at: string;
  user?: Profile;
}

export interface MeatspaceReaction {
  id: string;
  post_id: string;
  user_id: string;
  reaction_type: string;
  created_at: string;
}

export interface UserPoints {
  id: string;
  user_id: string;
  total_points: number;
  level: number;
  updated_at: string;
}

export interface UserBadge {
  id: string;
  user_id: string;
  badge_id: string;
  badge_name: string;
  badge_icon: string;
  unlocked_at: string;
}

export interface UserFollower {
  id: string;
  follower_id: string;
  following_id: string;
  created_at: string;
}
