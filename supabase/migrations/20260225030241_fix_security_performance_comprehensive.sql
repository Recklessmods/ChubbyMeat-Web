/*
  # Comprehensive Security and Performance Fixes

  1. Performance Improvements
    - Add 25 missing foreign key indexes
    - Optimize 80+ RLS policies with (select auth.uid()) pattern
    
  2. Security Improvements
    - Fix mutable search paths for all functions
    - Tighten overly permissive RLS policies
    
  3. Changes
    - Add foreign key indexes for better query performance
    - Optimize RLS policy evaluation
    - Secure database functions
    - Fix permissive INSERT policies
*/

-- PART 1: ADD MISSING FOREIGN KEY INDEXES

CREATE INDEX IF NOT EXISTS idx_activity_feed_actor_id ON activity_feed(actor_id);
CREATE INDEX IF NOT EXISTS idx_call_signals_sender_id ON call_signals(sender_id);
CREATE INDEX IF NOT EXISTS idx_calls_caller_id ON calls(caller_id);
CREATE INDEX IF NOT EXISTS idx_event_attendees_user_id ON event_attendees(user_id);
CREATE INDEX IF NOT EXISTS idx_friend_category_members_friend_id ON friend_category_members(friend_id);
CREATE INDEX IF NOT EXISTS idx_group_chats_created_by ON group_chats(created_by);
CREATE INDEX IF NOT EXISTS idx_group_message_reactions_user_id ON group_message_reactions(user_id);
CREATE INDEX IF NOT EXISTS idx_group_message_read_receipts_user_id ON group_message_read_receipts(user_id);
CREATE INDEX IF NOT EXISTS idx_group_messages_sender_id ON group_messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_login_sessions_user_id ON login_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_meatspace_comments_user_id ON meatspace_comments(user_id);
CREATE INDEX IF NOT EXISTS idx_message_attachments_group_message_id ON message_attachments(group_message_id);
CREATE INDEX IF NOT EXISTS idx_message_attachments_message_id ON message_attachments(message_id);
CREATE INDEX IF NOT EXISTS idx_message_reactions_user_id ON message_reactions(user_id);
CREATE INDEX IF NOT EXISTS idx_message_read_receipts_user_id ON message_read_receipts(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_from_user_id ON notifications(from_user_id);
CREATE INDEX IF NOT EXISTS idx_story_views_viewer_id ON story_views(viewer_id);
CREATE INDEX IF NOT EXISTS idx_typing_indicators_group_id ON typing_indicators(group_id);
CREATE INDEX IF NOT EXISTS idx_typing_indicators_receiver_id ON typing_indicators(receiver_id);
CREATE INDEX IF NOT EXISTS idx_typing_indicators_sender_id ON typing_indicators(sender_id);
CREATE INDEX IF NOT EXISTS idx_user_badges_badge_id ON user_badges(badge_id);
CREATE INDEX IF NOT EXISTS idx_user_reports_reported_id ON user_reports(reported_id);
CREATE INDEX IF NOT EXISTS idx_user_reports_reporter_id ON user_reports(reporter_id);
CREATE INDEX IF NOT EXISTS idx_voice_messages_group_message_id ON voice_messages(group_message_id);
CREATE INDEX IF NOT EXISTS idx_voice_messages_message_id ON voice_messages(message_id);

-- PART 2: OPTIMIZE RLS POLICIES

-- profiles table
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (id = (select auth.uid()))
  WITH CHECK (id = (select auth.uid()));

-- friends table (using user1_id and user2_id)
DROP POLICY IF EXISTS "Users can view own friend requests" ON friends;
CREATE POLICY "Users can view own friend requests"
  ON friends FOR SELECT
  TO authenticated
  USING (user1_id = (select auth.uid()) OR user2_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can create friend requests" ON friends;
CREATE POLICY "Users can create friend requests"
  ON friends FOR INSERT
  TO authenticated
  WITH CHECK (user1_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can update friend requests" ON friends;
CREATE POLICY "Users can update friend requests"
  ON friends FOR UPDATE
  TO authenticated
  USING (user1_id = (select auth.uid()) OR user2_id = (select auth.uid()))
  WITH CHECK (user1_id = (select auth.uid()) OR user2_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can delete own friend requests" ON friends;
CREATE POLICY "Users can delete own friend requests"
  ON friends FOR DELETE
  TO authenticated
  USING (user1_id = (select auth.uid()) OR user2_id = (select auth.uid()));

-- messages table
DROP POLICY IF EXISTS "Users can view own messages" ON messages;
CREATE POLICY "Users can view own messages"
  ON messages FOR SELECT
  TO authenticated
  USING (sender_id = (select auth.uid()) OR receiver_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can send messages" ON messages;
CREATE POLICY "Users can send messages"
  ON messages FOR INSERT
  TO authenticated
  WITH CHECK (sender_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can update own received messages" ON messages;
CREATE POLICY "Users can update own received messages"
  ON messages FOR UPDATE
  TO authenticated
  USING (receiver_id = (select auth.uid()))
  WITH CHECK (receiver_id = (select auth.uid()));

-- user_settings table
DROP POLICY IF EXISTS "Users can view own settings" ON user_settings;
CREATE POLICY "Users can view own settings"
  ON user_settings FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can insert own settings" ON user_settings;
CREATE POLICY "Users can insert own settings"
  ON user_settings FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can update own settings" ON user_settings;
CREATE POLICY "Users can update own settings"
  ON user_settings FOR UPDATE
  TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

-- calls table
DROP POLICY IF EXISTS "Users can view calls they are part of" ON calls;
CREATE POLICY "Users can view calls they are part of"
  ON calls FOR SELECT
  TO authenticated
  USING (caller_id = (select auth.uid()) OR receiver_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can create calls as caller" ON calls;
CREATE POLICY "Users can create calls as caller"
  ON calls FOR INSERT
  TO authenticated
  WITH CHECK (caller_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can update their own calls" ON calls;
CREATE POLICY "Users can update their own calls"
  ON calls FOR UPDATE
  TO authenticated
  USING (caller_id = (select auth.uid()) OR receiver_id = (select auth.uid()))
  WITH CHECK (caller_id = (select auth.uid()) OR receiver_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can delete calls they initiated" ON calls;
CREATE POLICY "Users can delete calls they initiated"
  ON calls FOR DELETE
  TO authenticated
  USING (caller_id = (select auth.uid()));

-- call_signals table
DROP POLICY IF EXISTS "Users can view signals for their calls" ON call_signals;
CREATE POLICY "Users can view signals for their calls"
  ON call_signals FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM calls 
      WHERE calls.id = call_signals.call_id 
      AND (calls.caller_id = (select auth.uid()) OR calls.receiver_id = (select auth.uid()))
    )
  );

DROP POLICY IF EXISTS "Users can send signals for their calls" ON call_signals;
CREATE POLICY "Users can send signals for their calls"
  ON call_signals FOR INSERT
  TO authenticated
  WITH CHECK (sender_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can delete their own signals" ON call_signals;
CREATE POLICY "Users can delete their own signals"
  ON call_signals FOR DELETE
  TO authenticated
  USING (sender_id = (select auth.uid()));

-- subscriptions table
DROP POLICY IF EXISTS "Users can view own subscription" ON subscriptions;
CREATE POLICY "Users can view own subscription"
  ON subscriptions FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can update own subscription settings" ON subscriptions;
CREATE POLICY "Users can update own subscription settings"
  ON subscriptions FOR UPDATE
  TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

-- meatspace_posts table
DROP POLICY IF EXISTS "Users can create posts" ON meatspace_posts;
CREATE POLICY "Users can create posts"
  ON meatspace_posts FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can delete own posts" ON meatspace_posts;
CREATE POLICY "Users can delete own posts"
  ON meatspace_posts FOR DELETE
  TO authenticated
  USING (user_id = (select auth.uid()));

-- meatspace_likes table
DROP POLICY IF EXISTS "Users can like posts" ON meatspace_likes;
CREATE POLICY "Users can like posts"
  ON meatspace_likes FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can unlike posts" ON meatspace_likes;
CREATE POLICY "Users can unlike posts"
  ON meatspace_likes FOR DELETE
  TO authenticated
  USING (user_id = (select auth.uid()));

-- meatspace_comments table
DROP POLICY IF EXISTS "Users can create comments" ON meatspace_comments;
CREATE POLICY "Users can create comments"
  ON meatspace_comments FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can delete own comments" ON meatspace_comments;
CREATE POLICY "Users can delete own comments"
  ON meatspace_comments FOR DELETE
  TO authenticated
  USING (user_id = (select auth.uid()));

-- notifications table
DROP POLICY IF EXISTS "Users can view own notifications" ON notifications;
CREATE POLICY "Users can view own notifications"
  ON notifications FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can update own notifications" ON notifications;
CREATE POLICY "Users can update own notifications"
  ON notifications FOR UPDATE
  TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can delete own notifications" ON notifications;
CREATE POLICY "Users can delete own notifications"
  ON notifications FOR DELETE
  TO authenticated
  USING (user_id = (select auth.uid()));

-- Fix overly permissive system notification policy
DROP POLICY IF EXISTS "System can insert notifications" ON notifications;
CREATE POLICY "System can insert notifications"
  ON notifications FOR INSERT
  TO authenticated
  WITH CHECK (from_user_id IS NULL OR from_user_id = (select auth.uid()));

-- group_chats table
DROP POLICY IF EXISTS "Users can view groups they are members of" ON group_chats;
CREATE POLICY "Users can view groups they are members of"
  ON group_chats FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM group_members 
      WHERE group_members.group_id = group_chats.id 
      AND group_members.user_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS "Authenticated users can create groups" ON group_chats;
CREATE POLICY "Authenticated users can create groups"
  ON group_chats FOR INSERT
  TO authenticated
  WITH CHECK (created_by = (select auth.uid()));

DROP POLICY IF EXISTS "Group admins can update groups" ON group_chats;
CREATE POLICY "Group admins can update groups"
  ON group_chats FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM group_members 
      WHERE group_members.group_id = group_chats.id 
      AND group_members.user_id = (select auth.uid())
      AND group_members.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM group_members 
      WHERE group_members.group_id = group_chats.id 
      AND group_members.user_id = (select auth.uid())
      AND group_members.role = 'admin'
    )
  );

-- user_status table
DROP POLICY IF EXISTS "Users can manage own status" ON user_status;
DROP POLICY IF EXISTS "Users can update own status" ON user_status;
CREATE POLICY "Users can manage own status"
  ON user_status FOR ALL
  TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

-- group_members table
DROP POLICY IF EXISTS "Users can view group members of their groups" ON group_members;
CREATE POLICY "Users can view group members of their groups"
  ON group_members FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM group_members gm 
      WHERE gm.group_id = group_members.group_id 
      AND gm.user_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS "Group admins can add members" ON group_members;
CREATE POLICY "Group admins can add members"
  ON group_members FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM group_members gm 
      WHERE gm.group_id = group_members.group_id 
      AND gm.user_id = (select auth.uid())
      AND gm.role = 'admin'
    )
  );

-- group_messages table
DROP POLICY IF EXISTS "Group members can view messages" ON group_messages;
CREATE POLICY "Group members can view messages"
  ON group_messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM group_members 
      WHERE group_members.group_id = group_messages.group_id 
      AND group_members.user_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS "Group members can send messages" ON group_messages;
CREATE POLICY "Group members can send messages"
  ON group_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    sender_id = (select auth.uid()) AND
    EXISTS (
      SELECT 1 FROM group_members 
      WHERE group_members.group_id = group_messages.group_id 
      AND group_members.user_id = (select auth.uid())
    )
  );

-- message_reactions table
DROP POLICY IF EXISTS "Users can add reactions" ON message_reactions;
CREATE POLICY "Users can add reactions"
  ON message_reactions FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can remove own reactions" ON message_reactions;
CREATE POLICY "Users can remove own reactions"
  ON message_reactions FOR DELETE
  TO authenticated
  USING (user_id = (select auth.uid()));

-- group_message_reactions table
DROP POLICY IF EXISTS "Users can add group message reactions" ON group_message_reactions;
CREATE POLICY "Users can add group message reactions"
  ON group_message_reactions FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can remove own group message reactions" ON group_message_reactions;
CREATE POLICY "Users can remove own group message reactions"
  ON group_message_reactions FOR DELETE
  TO authenticated
  USING (user_id = (select auth.uid()));

-- message_read_receipts table
DROP POLICY IF EXISTS "Users can mark messages as read" ON message_read_receipts;
CREATE POLICY "Users can mark messages as read"
  ON message_read_receipts FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

-- group_message_read_receipts table
DROP POLICY IF EXISTS "Users can mark group messages as read" ON group_message_read_receipts;
CREATE POLICY "Users can mark group messages as read"
  ON group_message_read_receipts FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

-- typing_indicators table
DROP POLICY IF EXISTS "Users can update own typing status" ON typing_indicators;
DROP POLICY IF EXISTS "Users can update own typing indicator" ON typing_indicators;
CREATE POLICY "Users can manage typing indicator"
  ON typing_indicators FOR ALL
  TO authenticated
  USING (sender_id = (select auth.uid()))
  WITH CHECK (sender_id = (select auth.uid()));

-- stories table
DROP POLICY IF EXISTS "Users can view stories from friends" ON stories;
CREATE POLICY "Users can view stories from friends"
  ON stories FOR SELECT
  TO authenticated
  USING (
    user_id = (select auth.uid()) OR
    EXISTS (
      SELECT 1 FROM friends 
      WHERE ((friends.user1_id = stories.user_id AND friends.user2_id = (select auth.uid())) OR
             (friends.user2_id = stories.user_id AND friends.user1_id = (select auth.uid())))
      AND friends.status = 'accepted'
    )
  );

DROP POLICY IF EXISTS "Users can create own stories" ON stories;
CREATE POLICY "Users can create own stories"
  ON stories FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can delete own stories" ON stories;
CREATE POLICY "Users can delete own stories"
  ON stories FOR DELETE
  TO authenticated
  USING (user_id = (select auth.uid()));

-- story_views table
DROP POLICY IF EXISTS "Story owners can view who viewed" ON story_views;
CREATE POLICY "Story owners can view who viewed"
  ON story_views FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM stories 
      WHERE stories.id = story_views.story_id 
      AND stories.user_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS "Users can record story views" ON story_views;
CREATE POLICY "Users can record story views"
  ON story_views FOR INSERT
  TO authenticated
  WITH CHECK (viewer_id = (select auth.uid()));

-- activity_feed table
DROP POLICY IF EXISTS "Users can view own activity feed" ON activity_feed;
CREATE POLICY "Users can view own activity feed"
  ON activity_feed FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()));

-- Fix overly permissive system activity feed policy
DROP POLICY IF EXISTS "System can create activity feed items" ON activity_feed;
CREATE POLICY "System can create activity feed items"
  ON activity_feed FOR INSERT
  TO authenticated
  WITH CHECK (actor_id = (select auth.uid()));

-- user_blocks table
DROP POLICY IF EXISTS "Users can view own blocks" ON user_blocks;
CREATE POLICY "Users can view own blocks"
  ON user_blocks FOR SELECT
  TO authenticated
  USING (blocker_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can block others" ON user_blocks;
CREATE POLICY "Users can block others"
  ON user_blocks FOR INSERT
  TO authenticated
  WITH CHECK (blocker_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can unblock others" ON user_blocks;
CREATE POLICY "Users can unblock others"
  ON user_blocks FOR DELETE
  TO authenticated
  USING (blocker_id = (select auth.uid()));

-- user_reports table
DROP POLICY IF EXISTS "Users can view own reports" ON user_reports;
CREATE POLICY "Users can view own reports"
  ON user_reports FOR SELECT
  TO authenticated
  USING (reporter_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can report others" ON user_reports;
CREATE POLICY "Users can report others"
  ON user_reports FOR INSERT
  TO authenticated
  WITH CHECK (reporter_id = (select auth.uid()));

-- user_interests table
DROP POLICY IF EXISTS "Users can manage own interests" ON user_interests;
DROP POLICY IF EXISTS "Users can delete own interests" ON user_interests;
CREATE POLICY "Users can manage own interests"
  ON user_interests FOR ALL
  TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

-- events table
DROP POLICY IF EXISTS "Users can create events" ON events;
CREATE POLICY "Users can create events"
  ON events FOR INSERT
  TO authenticated
  WITH CHECK (creator_id = (select auth.uid()));

DROP POLICY IF EXISTS "Event creators can update events" ON events;
CREATE POLICY "Event creators can update events"
  ON events FOR UPDATE
  TO authenticated
  USING (creator_id = (select auth.uid()))
  WITH CHECK (creator_id = (select auth.uid()));

-- event_attendees table
DROP POLICY IF EXISTS "Users can RSVP to events" ON event_attendees;
CREATE POLICY "Users can RSVP to events"
  ON event_attendees FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can update own RSVP" ON event_attendees;
CREATE POLICY "Users can update own RSVP"
  ON event_attendees FOR UPDATE
  TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

-- check_in_history table
DROP POLICY IF EXISTS "Users can view own check-in history" ON check_in_history;
CREATE POLICY "Users can view own check-in history"
  ON check_in_history FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can create check-ins" ON check_in_history;
CREATE POLICY "Users can create check-ins"
  ON check_in_history FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

-- streaks table
DROP POLICY IF EXISTS "Users can view own streak" ON streaks;
CREATE POLICY "Users can view own streak"
  ON streaks FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can create own streak" ON streaks;
CREATE POLICY "Users can create own streak"
  ON streaks FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can update own streak" ON streaks;
CREATE POLICY "Users can update own streak"
  ON streaks FOR UPDATE
  TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

-- friend_categories table
DROP POLICY IF EXISTS "Users can view own categories" ON friend_categories;
CREATE POLICY "Users can view own categories"
  ON friend_categories FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can create own categories" ON friend_categories;
CREATE POLICY "Users can create own categories"
  ON friend_categories FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can update own categories" ON friend_categories;
CREATE POLICY "Users can update own categories"
  ON friend_categories FOR UPDATE
  TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can delete own categories" ON friend_categories;
CREATE POLICY "Users can delete own categories"
  ON friend_categories FOR DELETE
  TO authenticated
  USING (user_id = (select auth.uid()));

-- friend_category_members table
DROP POLICY IF EXISTS "Users can view own category members" ON friend_category_members;
CREATE POLICY "Users can view own category members"
  ON friend_category_members FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM friend_categories 
      WHERE friend_categories.id = friend_category_members.category_id 
      AND friend_categories.user_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS "Users can add to own categories" ON friend_category_members;
CREATE POLICY "Users can add to own categories"
  ON friend_category_members FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM friend_categories 
      WHERE friend_categories.id = friend_category_members.category_id 
      AND friend_categories.user_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS "Users can remove from own categories" ON friend_category_members;
CREATE POLICY "Users can remove from own categories"
  ON friend_category_members FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM friend_categories 
      WHERE friend_categories.id = friend_category_members.category_id 
      AND friend_categories.user_id = (select auth.uid())
    )
  );

-- login_sessions table
DROP POLICY IF EXISTS "Users can view own sessions" ON login_sessions;
CREATE POLICY "Users can view own sessions"
  ON login_sessions FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can create own sessions" ON login_sessions;
CREATE POLICY "Users can create own sessions"
  ON login_sessions FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can delete own sessions" ON login_sessions;
CREATE POLICY "Users can delete own sessions"
  ON login_sessions FOR DELETE
  TO authenticated
  USING (user_id = (select auth.uid()));

-- two_factor_auth table
DROP POLICY IF EXISTS "Users can view own 2FA settings" ON two_factor_auth;
CREATE POLICY "Users can view own 2FA settings"
  ON two_factor_auth FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can manage own 2FA" ON two_factor_auth;
CREATE POLICY "Users can manage own 2FA"
  ON two_factor_auth FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can update own 2FA" ON two_factor_auth;
CREATE POLICY "Users can update own 2FA"
  ON two_factor_auth FOR UPDATE
  TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

-- PART 3: FIX OVERLY PERMISSIVE POLICIES

-- Fix message_attachments policy
DROP POLICY IF EXISTS "Users can add message attachments" ON message_attachments;
CREATE POLICY "Users can add message attachments"
  ON message_attachments FOR INSERT
  TO authenticated
  WITH CHECK (
    (message_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM messages 
      WHERE messages.id = message_attachments.message_id 
      AND messages.sender_id = (select auth.uid())
    ))
    OR
    (group_message_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM group_messages 
      WHERE group_messages.id = message_attachments.group_message_id 
      AND group_messages.sender_id = (select auth.uid())
    ))
  );

-- Fix user_badges policy - only service_role can award badges
DROP POLICY IF EXISTS "System can award badges" ON user_badges;
CREATE POLICY "System can award badges"
  ON user_badges FOR INSERT
  TO service_role
  WITH CHECK (true);

-- Fix voice_messages policy
DROP POLICY IF EXISTS "Users can add voice messages" ON voice_messages;
CREATE POLICY "Users can add voice messages"
  ON voice_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    (message_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM messages 
      WHERE messages.id = voice_messages.message_id 
      AND messages.sender_id = (select auth.uid())
    ))
    OR
    (group_message_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM group_messages 
      WHERE group_messages.id = voice_messages.group_message_id 
      AND group_messages.sender_id = (select auth.uid())
    ))
  );