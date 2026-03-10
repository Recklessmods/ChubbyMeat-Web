/*
  # Add Comprehensive Social Features

  This migration adds all the major social and engagement features to the platform.

  ## New Tables

  ### Group Chats & Messaging
  - `group_chats` - Group chat rooms
  - `group_members` - Members in each group
  - `group_messages` - Messages in groups
  - `message_reactions` - Reactions to messages
  - `group_message_reactions` - Reactions to group messages
  - `message_read_receipts` - Track who read what
  - `group_message_read_receipts` - Track group message reads
  - `typing_indicators` - Real-time typing status
  - `voice_messages` - Voice message metadata
  - `message_attachments` - File attachments

  ### Social Features
  - `user_status` - Custom status messages and bio
  - `stories` - Temporary status updates
  - `story_views` - Track story viewers
  - `activity_feed` - User activity stream
  - `user_blocks` - Blocked users
  - `user_reports` - Report system

  ### Discovery & Events
  - `user_interests` - User interest tags
  - `events` - Meatspace events
  - `event_attendees` - Event RSVPs
  - `check_in_history` - Location check-in history

  ### Gamification
  - `badges` - Achievement badges
  - `user_badges` - User earned badges
  - `streaks` - Daily usage streaks
  - `friend_categories` - Organize friends
  - `friend_category_members` - Category membership

  ### Security & Privacy
  - `login_sessions` - Track login devices
  - `two_factor_auth` - 2FA settings

  ## Security
  - Enable RLS on all tables
  - Add appropriate policies for authenticated users
  - Ensure data ownership and privacy
*/

-- Group Chats
CREATE TABLE IF NOT EXISTS group_chats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  avatar_url text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS group_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid REFERENCES group_chats(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role text DEFAULT 'member' CHECK (role IN ('admin', 'moderator', 'member')),
  joined_at timestamptz DEFAULT now(),
  UNIQUE(group_id, user_id)
);

CREATE TABLE IF NOT EXISTS group_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid REFERENCES group_chats(id) ON DELETE CASCADE NOT NULL,
  sender_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  content text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Message Reactions
CREATE TABLE IF NOT EXISTS message_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid REFERENCES messages(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  emoji text NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(message_id, user_id, emoji)
);

CREATE TABLE IF NOT EXISTS group_message_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid REFERENCES group_messages(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  emoji text NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(message_id, user_id, emoji)
);

-- Read Receipts
CREATE TABLE IF NOT EXISTS message_read_receipts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid REFERENCES messages(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  read_at timestamptz DEFAULT now(),
  UNIQUE(message_id, user_id)
);

CREATE TABLE IF NOT EXISTS group_message_read_receipts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid REFERENCES group_messages(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  read_at timestamptz DEFAULT now(),
  UNIQUE(message_id, user_id)
);

-- Typing Indicators
CREATE TABLE IF NOT EXISTS typing_indicators (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  receiver_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  group_id uuid REFERENCES group_chats(id) ON DELETE CASCADE,
  is_typing boolean DEFAULT true,
  updated_at timestamptz DEFAULT now(),
  CHECK ((receiver_id IS NOT NULL AND group_id IS NULL) OR (receiver_id IS NULL AND group_id IS NOT NULL))
);

-- Voice Messages
CREATE TABLE IF NOT EXISTS voice_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid REFERENCES messages(id) ON DELETE CASCADE,
  group_message_id uuid REFERENCES group_messages(id) ON DELETE CASCADE,
  file_path text NOT NULL,
  duration_seconds integer NOT NULL,
  created_at timestamptz DEFAULT now(),
  CHECK ((message_id IS NOT NULL AND group_message_id IS NULL) OR (message_id IS NULL AND group_message_id IS NOT NULL))
);

-- Media Attachments
CREATE TABLE IF NOT EXISTS message_attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid REFERENCES messages(id) ON DELETE CASCADE,
  group_message_id uuid REFERENCES group_messages(id) ON DELETE CASCADE,
  file_path text NOT NULL,
  file_type text NOT NULL CHECK (file_type IN ('image', 'video', 'document', 'audio')),
  file_name text NOT NULL,
  file_size bigint,
  created_at timestamptz DEFAULT now(),
  CHECK ((message_id IS NOT NULL AND group_message_id IS NULL) OR (message_id IS NULL AND group_message_id IS NOT NULL))
);

-- User Status & Bio (extends profiles)
CREATE TABLE IF NOT EXISTS user_status (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  status_text text,
  status_emoji text,
  cover_photo_url text,
  updated_at timestamptz DEFAULT now()
);

-- Stories
CREATE TABLE IF NOT EXISTS stories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  media_url text NOT NULL,
  media_type text NOT NULL CHECK (media_type IN ('image', 'video')),
  caption text,
  created_at timestamptz DEFAULT now(),
  expires_at timestamptz DEFAULT (now() + interval '24 hours')
);

CREATE TABLE IF NOT EXISTS story_views (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  story_id uuid REFERENCES stories(id) ON DELETE CASCADE NOT NULL,
  viewer_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  viewed_at timestamptz DEFAULT now(),
  UNIQUE(story_id, viewer_id)
);

-- Activity Feed
CREATE TABLE IF NOT EXISTS activity_feed (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  actor_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  activity_type text NOT NULL CHECK (activity_type IN ('friend_request', 'friend_accept', 'new_story', 'badge_earned', 'event_invite', 'check_in')),
  reference_id uuid,
  content jsonb,
  created_at timestamptz DEFAULT now()
);

-- Block & Report
CREATE TABLE IF NOT EXISTS user_blocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  blocker_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  blocked_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(blocker_id, blocked_id),
  CHECK (blocker_id != blocked_id)
);

CREATE TABLE IF NOT EXISTS user_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  reported_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  reason text NOT NULL,
  description text,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'resolved')),
  created_at timestamptz DEFAULT now()
);

-- User Interests
CREATE TABLE IF NOT EXISTS user_interests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  interest text NOT NULL,
  UNIQUE(user_id, interest)
);

-- Events
CREATE TABLE IF NOT EXISTS events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  description text,
  location_lat double precision,
  location_lng double precision,
  location_name text,
  start_time timestamptz NOT NULL,
  end_time timestamptz,
  image_url text,
  max_attendees integer,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS event_attendees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid REFERENCES events(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  status text DEFAULT 'going' CHECK (status IN ('going', 'interested', 'not_going')),
  created_at timestamptz DEFAULT now(),
  UNIQUE(event_id, user_id)
);

-- Check-in History
CREATE TABLE IF NOT EXISTS check_in_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  location_lat double precision NOT NULL,
  location_lng double precision NOT NULL,
  location_name text,
  created_at timestamptz DEFAULT now()
);

-- Badges System
CREATE TABLE IF NOT EXISTS badges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  description text NOT NULL,
  icon_url text,
  criteria jsonb NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS user_badges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  badge_id uuid REFERENCES badges(id) ON DELETE CASCADE NOT NULL,
  earned_at timestamptz DEFAULT now(),
  UNIQUE(user_id, badge_id)
);

-- Streaks
CREATE TABLE IF NOT EXISTS streaks (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  current_streak integer DEFAULT 0,
  longest_streak integer DEFAULT 0,
  last_activity_date date DEFAULT CURRENT_DATE
);

-- Friend Categories
CREATE TABLE IF NOT EXISTS friend_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  color text,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, name)
);

CREATE TABLE IF NOT EXISTS friend_category_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid REFERENCES friend_categories(id) ON DELETE CASCADE NOT NULL,
  friend_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  UNIQUE(category_id, friend_id)
);

-- Login Sessions
CREATE TABLE IF NOT EXISTS login_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  device_name text,
  device_type text,
  ip_address text,
  user_agent text,
  last_active timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- Two Factor Auth
CREATE TABLE IF NOT EXISTS two_factor_auth (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  enabled boolean DEFAULT false,
  secret text,
  backup_codes text[],
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE group_chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE message_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_message_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE message_read_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_message_read_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE typing_indicators ENABLE ROW LEVEL SECURITY;
ALTER TABLE voice_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE stories ENABLE ROW LEVEL SECURITY;
ALTER TABLE story_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_feed ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_interests ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_attendees ENABLE ROW LEVEL SECURITY;
ALTER TABLE check_in_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE streaks ENABLE ROW LEVEL SECURITY;
ALTER TABLE friend_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE friend_category_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE login_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE two_factor_auth ENABLE ROW LEVEL SECURITY;
ALTER TABLE message_attachments ENABLE ROW LEVEL SECURITY;

-- RLS Policies for Group Chats
CREATE POLICY "Users can view groups they are members of"
  ON group_chats FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM group_members
      WHERE group_members.group_id = group_chats.id
      AND group_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Authenticated users can create groups"
  ON group_chats FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Group admins can update groups"
  ON group_chats FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM group_members
      WHERE group_members.group_id = group_chats.id
      AND group_members.user_id = auth.uid()
      AND group_members.role = 'admin'
    )
  );

-- Group Members Policies
CREATE POLICY "Users can view group members of their groups"
  ON group_members FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM group_members gm
      WHERE gm.group_id = group_members.group_id
      AND gm.user_id = auth.uid()
    )
  );

CREATE POLICY "Group admins can add members"
  ON group_members FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM group_members gm
      WHERE gm.group_id = group_members.group_id
      AND gm.user_id = auth.uid()
      AND gm.role IN ('admin', 'moderator')
    )
  );

-- Group Messages Policies
CREATE POLICY "Group members can view messages"
  ON group_messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM group_members
      WHERE group_members.group_id = group_messages.group_id
      AND group_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Group members can send messages"
  ON group_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM group_members
      WHERE group_members.group_id = group_messages.group_id
      AND group_members.user_id = auth.uid()
    )
    AND auth.uid() = sender_id
  );

-- Message Reactions Policies
CREATE POLICY "Users can view reactions"
  ON message_reactions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can add reactions"
  ON message_reactions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can remove own reactions"
  ON message_reactions FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Group message reactions policies
CREATE POLICY "Users can view group message reactions"
  ON group_message_reactions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can add group message reactions"
  ON group_message_reactions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can remove own group message reactions"
  ON group_message_reactions FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Read Receipts Policies
CREATE POLICY "Users can view read receipts"
  ON message_read_receipts FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can mark messages as read"
  ON message_read_receipts FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view group read receipts"
  ON group_message_read_receipts FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can mark group messages as read"
  ON group_message_read_receipts FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Typing Indicators Policies
CREATE POLICY "Users can view typing indicators"
  ON typing_indicators FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can update own typing status"
  ON typing_indicators FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = sender_id);

CREATE POLICY "Users can update own typing indicator"
  ON typing_indicators FOR UPDATE
  TO authenticated
  USING (auth.uid() = sender_id);

-- User Status Policies
CREATE POLICY "Anyone can view user status"
  ON user_status FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can manage own status"
  ON user_status FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own status"
  ON user_status FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

-- Stories Policies
CREATE POLICY "Users can view stories from friends"
  ON stories FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM friends
      WHERE (friends.user1_id = auth.uid() AND friends.user2_id = stories.user_id AND friends.status = 'accepted')
      OR (friends.user2_id = auth.uid() AND friends.user1_id = stories.user_id AND friends.status = 'accepted')
    )
  );

CREATE POLICY "Users can create own stories"
  ON stories FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own stories"
  ON stories FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Story Views Policies
CREATE POLICY "Story owners can view who viewed"
  ON story_views FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM stories
      WHERE stories.id = story_views.story_id
      AND stories.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can record story views"
  ON story_views FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = viewer_id);

-- Activity Feed Policies
CREATE POLICY "Users can view own activity feed"
  ON activity_feed FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "System can create activity feed items"
  ON activity_feed FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- User Blocks Policies
CREATE POLICY "Users can view own blocks"
  ON user_blocks FOR SELECT
  TO authenticated
  USING (auth.uid() = blocker_id);

CREATE POLICY "Users can block others"
  ON user_blocks FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = blocker_id);

CREATE POLICY "Users can unblock others"
  ON user_blocks FOR DELETE
  TO authenticated
  USING (auth.uid() = blocker_id);

-- User Reports Policies
CREATE POLICY "Users can view own reports"
  ON user_reports FOR SELECT
  TO authenticated
  USING (auth.uid() = reporter_id);

CREATE POLICY "Users can report others"
  ON user_reports FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = reporter_id);

-- User Interests Policies
CREATE POLICY "Anyone can view user interests"
  ON user_interests FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can manage own interests"
  ON user_interests FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own interests"
  ON user_interests FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Events Policies
CREATE POLICY "Users can view public events"
  ON events FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can create events"
  ON events FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "Event creators can update events"
  ON events FOR UPDATE
  TO authenticated
  USING (auth.uid() = creator_id);

-- Event Attendees Policies
CREATE POLICY "Users can view event attendees"
  ON event_attendees FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can RSVP to events"
  ON event_attendees FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own RSVP"
  ON event_attendees FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

-- Check-in History Policies
CREATE POLICY "Users can view own check-in history"
  ON check_in_history FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create check-ins"
  ON check_in_history FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Badges Policies
CREATE POLICY "Anyone can view badges"
  ON badges FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Anyone can view user badges"
  ON user_badges FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "System can award badges"
  ON user_badges FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Streaks Policies
CREATE POLICY "Users can view own streak"
  ON streaks FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own streak"
  ON streaks FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own streak"
  ON streaks FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

-- Friend Categories Policies
CREATE POLICY "Users can view own categories"
  ON friend_categories FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own categories"
  ON friend_categories FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own categories"
  ON friend_categories FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own categories"
  ON friend_categories FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Friend Category Members Policies
CREATE POLICY "Users can view own category members"
  ON friend_category_members FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM friend_categories
      WHERE friend_categories.id = friend_category_members.category_id
      AND friend_categories.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can add to own categories"
  ON friend_category_members FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM friend_categories
      WHERE friend_categories.id = friend_category_members.category_id
      AND friend_categories.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can remove from own categories"
  ON friend_category_members FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM friend_categories
      WHERE friend_categories.id = friend_category_members.category_id
      AND friend_categories.user_id = auth.uid()
    )
  );

-- Login Sessions Policies
CREATE POLICY "Users can view own sessions"
  ON login_sessions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own sessions"
  ON login_sessions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own sessions"
  ON login_sessions FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Two Factor Auth Policies
CREATE POLICY "Users can view own 2FA settings"
  ON two_factor_auth FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own 2FA"
  ON two_factor_auth FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own 2FA"
  ON two_factor_auth FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

-- Message Attachments Policies
CREATE POLICY "Users can view message attachments"
  ON message_attachments FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can add message attachments"
  ON message_attachments FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Voice Messages Policies
CREATE POLICY "Users can view voice messages"
  ON voice_messages FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can add voice messages"
  ON voice_messages FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_group_members_user_id ON group_members(user_id);
CREATE INDEX IF NOT EXISTS idx_group_members_group_id ON group_members(group_id);
CREATE INDEX IF NOT EXISTS idx_group_messages_group_id ON group_messages(group_id);
CREATE INDEX IF NOT EXISTS idx_message_reactions_message_id ON message_reactions(message_id);
CREATE INDEX IF NOT EXISTS idx_stories_user_id ON stories(user_id);
CREATE INDEX IF NOT EXISTS idx_stories_expires_at ON stories(expires_at);
CREATE INDEX IF NOT EXISTS idx_activity_feed_user_id ON activity_feed(user_id);
CREATE INDEX IF NOT EXISTS idx_user_blocks_blocker_id ON user_blocks(blocker_id);
CREATE INDEX IF NOT EXISTS idx_user_blocks_blocked_id ON user_blocks(blocked_id);
CREATE INDEX IF NOT EXISTS idx_events_creator_id ON events(creator_id);
CREATE INDEX IF NOT EXISTS idx_events_start_time ON events(start_time);
CREATE INDEX IF NOT EXISTS idx_check_in_history_user_id ON check_in_history(user_id);

-- Insert some default badges
INSERT INTO badges (name, description, criteria) VALUES
  ('Early Adopter', 'One of the first users on the platform', '{"type": "account_age", "days": 30}'),
  ('Social Butterfly', 'Made 50 friends', '{"type": "friend_count", "count": 50}'),
  ('Explorer', 'Checked in at 10 different locations', '{"type": "check_ins", "count": 10}'),
  ('Storyteller', 'Posted 100 stories', '{"type": "stories", "count": 100}'),
  ('Event Host', 'Created 5 events', '{"type": "events_created", "count": 5}'),
  ('Streak Master', 'Maintained a 30-day streak', '{"type": "streak", "days": 30}')
ON CONFLICT (name) DO NOTHING;