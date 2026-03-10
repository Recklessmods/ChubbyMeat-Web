/*
  # Fix Security and Performance Issues

  ## Performance Improvements
  
  ### 1. Foreign Key Indexes
  Creates indexes for all foreign key columns to improve query performance across 25 foreign keys
  
  ### 2. RLS Policy Optimization
  Optimizes all RLS policies by wrapping auth.uid() in SELECT to prevent re-evaluation for each row
  
  ## Security Improvements
  
  ### 1. Restrictive RLS Policies
  Fixes overly permissive policies that could bypass security
  
  ### 2. Function Security
  Sets proper search paths for all functions to prevent security issues
*/

-- =====================================================
-- PART 1: ADD FOREIGN KEY INDEXES
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_activity_feed_actor_id ON public.activity_feed(actor_id);
CREATE INDEX IF NOT EXISTS idx_call_signals_sender_id ON public.call_signals(sender_id);
CREATE INDEX IF NOT EXISTS idx_calls_caller_id ON public.calls(caller_id);
CREATE INDEX IF NOT EXISTS idx_event_attendees_user_id ON public.event_attendees(user_id);
CREATE INDEX IF NOT EXISTS idx_friend_category_members_friend_id ON public.friend_category_members(friend_id);
CREATE INDEX IF NOT EXISTS idx_group_chats_created_by ON public.group_chats(created_by);
CREATE INDEX IF NOT EXISTS idx_group_message_reactions_user_id ON public.group_message_reactions(user_id);
CREATE INDEX IF NOT EXISTS idx_group_message_read_receipts_user_id ON public.group_message_read_receipts(user_id);
CREATE INDEX IF NOT EXISTS idx_group_messages_sender_id ON public.group_messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_login_sessions_user_id ON public.login_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_meatspace_comments_user_id_fk ON public.meatspace_comments(user_id);
CREATE INDEX IF NOT EXISTS idx_message_attachments_group_message_id ON public.message_attachments(group_message_id);
CREATE INDEX IF NOT EXISTS idx_message_attachments_message_id ON public.message_attachments(message_id);
CREATE INDEX IF NOT EXISTS idx_message_reactions_user_id ON public.message_reactions(user_id);
CREATE INDEX IF NOT EXISTS idx_message_read_receipts_user_id ON public.message_read_receipts(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_from_user_id ON public.notifications(from_user_id);
CREATE INDEX IF NOT EXISTS idx_story_views_viewer_id ON public.story_views(viewer_id);
CREATE INDEX IF NOT EXISTS idx_typing_indicators_group_id ON public.typing_indicators(group_id);
CREATE INDEX IF NOT EXISTS idx_typing_indicators_receiver_id ON public.typing_indicators(receiver_id);
CREATE INDEX IF NOT EXISTS idx_typing_indicators_sender_id ON public.typing_indicators(sender_id);
CREATE INDEX IF NOT EXISTS idx_user_badges_badge_id ON public.user_badges(badge_id);
CREATE INDEX IF NOT EXISTS idx_user_reports_reported_id ON public.user_reports(reported_id);
CREATE INDEX IF NOT EXISTS idx_user_reports_reporter_id ON public.user_reports(reporter_id);
CREATE INDEX IF NOT EXISTS idx_voice_messages_group_message_id ON public.voice_messages(group_message_id);
CREATE INDEX IF NOT EXISTS idx_voice_messages_message_id ON public.voice_messages(message_id);

-- =====================================================
-- PART 2: OPTIMIZE RLS POLICIES
-- =====================================================

-- profiles table
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;

CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = id);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = id)
  WITH CHECK ((select auth.uid()) = id);

-- friends table (uses user1_id and user2_id)
DROP POLICY IF EXISTS "Users can view own friend requests" ON public.friends;
DROP POLICY IF EXISTS "Users can create friend requests" ON public.friends;
DROP POLICY IF EXISTS "Users can update friend requests" ON public.friends;
DROP POLICY IF EXISTS "Users can delete own friend requests" ON public.friends;

CREATE POLICY "Users can view own friend requests"
  ON public.friends FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user1_id OR (select auth.uid()) = user2_id);

CREATE POLICY "Users can create friend requests"
  ON public.friends FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user1_id);

CREATE POLICY "Users can update friend requests"
  ON public.friends FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user1_id OR (select auth.uid()) = user2_id)
  WITH CHECK ((select auth.uid()) = user1_id OR (select auth.uid()) = user2_id);

CREATE POLICY "Users can delete own friend requests"
  ON public.friends FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user1_id);

-- messages table
DROP POLICY IF EXISTS "Users can view own messages" ON public.messages;
DROP POLICY IF EXISTS "Users can send messages" ON public.messages;
DROP POLICY IF EXISTS "Users can update own received messages" ON public.messages;

CREATE POLICY "Users can view own messages"
  ON public.messages FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = sender_id OR (select auth.uid()) = receiver_id);

CREATE POLICY "Users can send messages"
  ON public.messages FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = sender_id);

CREATE POLICY "Users can update own received messages"
  ON public.messages FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = receiver_id)
  WITH CHECK ((select auth.uid()) = receiver_id);

-- user_status table
DROP POLICY IF EXISTS "Users can manage own status" ON public.user_status;
DROP POLICY IF EXISTS "Users can update own status" ON public.user_status;

CREATE POLICY "Users can manage own status"
  ON public.user_status FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can update own status"
  ON public.user_status FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- calls table
DROP POLICY IF EXISTS "Users can view calls they are part of" ON public.calls;
DROP POLICY IF EXISTS "Users can create calls as caller" ON public.calls;
DROP POLICY IF EXISTS "Users can update their own calls" ON public.calls;
DROP POLICY IF EXISTS "Users can delete calls they initiated" ON public.calls;

CREATE POLICY "Users can view calls they are part of"
  ON public.calls FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = caller_id OR (select auth.uid()) = receiver_id);

CREATE POLICY "Users can create calls as caller"
  ON public.calls FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = caller_id);

CREATE POLICY "Users can update their own calls"
  ON public.calls FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = caller_id OR (select auth.uid()) = receiver_id)
  WITH CHECK ((select auth.uid()) = caller_id OR (select auth.uid()) = receiver_id);

CREATE POLICY "Users can delete calls they initiated"
  ON public.calls FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = caller_id);

-- call_signals table
DROP POLICY IF EXISTS "Users can view signals for their calls" ON public.call_signals;
DROP POLICY IF EXISTS "Users can send signals for their calls" ON public.call_signals;
DROP POLICY IF EXISTS "Users can delete their own signals" ON public.call_signals;

CREATE POLICY "Users can view signals for their calls"
  ON public.call_signals FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.calls
      WHERE calls.id = call_signals.call_id
      AND ((select auth.uid()) = calls.caller_id OR (select auth.uid()) = calls.receiver_id)
    )
  );

CREATE POLICY "Users can send signals for their calls"
  ON public.call_signals FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = sender_id);

CREATE POLICY "Users can delete their own signals"
  ON public.call_signals FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = sender_id);

-- message_reactions table
DROP POLICY IF EXISTS "Users can add reactions" ON public.message_reactions;
DROP POLICY IF EXISTS "Users can remove own reactions" ON public.message_reactions;

CREATE POLICY "Users can add reactions"
  ON public.message_reactions FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can remove own reactions"
  ON public.message_reactions FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- group_message_reactions table
DROP POLICY IF EXISTS "Users can add group message reactions" ON public.group_message_reactions;
DROP POLICY IF EXISTS "Users can remove own group message reactions" ON public.group_message_reactions;

CREATE POLICY "Users can add group message reactions"
  ON public.group_message_reactions FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can remove own group message reactions"
  ON public.group_message_reactions FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- message_read_receipts table
DROP POLICY IF EXISTS "Users can mark messages as read" ON public.message_read_receipts;

CREATE POLICY "Users can mark messages as read"
  ON public.message_read_receipts FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

-- group_message_read_receipts table
DROP POLICY IF EXISTS "Users can mark group messages as read" ON public.group_message_read_receipts;

CREATE POLICY "Users can mark group messages as read"
  ON public.group_message_read_receipts FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

-- typing_indicators table
DROP POLICY IF EXISTS "Users can update own typing status" ON public.typing_indicators;
DROP POLICY IF EXISTS "Users can update own typing indicator" ON public.typing_indicators;

CREATE POLICY "Users can update own typing indicator"
  ON public.typing_indicators FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = sender_id);

CREATE POLICY "Users can update own typing status"
  ON public.typing_indicators FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = sender_id)
  WITH CHECK ((select auth.uid()) = sender_id);

-- subscriptions table
DROP POLICY IF EXISTS "Users can view own subscription" ON public.subscriptions;
DROP POLICY IF EXISTS "Users can update own subscription settings" ON public.subscriptions;

CREATE POLICY "Users can view own subscription"
  ON public.subscriptions FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can update own subscription settings"
  ON public.subscriptions FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- user_settings table
DROP POLICY IF EXISTS "Users can view own settings" ON public.user_settings;
DROP POLICY IF EXISTS "Users can insert own settings" ON public.user_settings;
DROP POLICY IF EXISTS "Users can update own settings" ON public.user_settings;
DROP POLICY IF EXISTS "Users can delete own settings" ON public.user_settings;

CREATE POLICY "Users can view own settings"
  ON public.user_settings FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can insert own settings"
  ON public.user_settings FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can update own settings"
  ON public.user_settings FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can delete own settings"
  ON public.user_settings FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- meatspace_posts table
DROP POLICY IF EXISTS "Users can create posts" ON public.meatspace_posts;
DROP POLICY IF EXISTS "Users can delete own posts" ON public.meatspace_posts;

CREATE POLICY "Users can create posts"
  ON public.meatspace_posts FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can delete own posts"
  ON public.meatspace_posts FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- meatspace_likes table
DROP POLICY IF EXISTS "Users can like posts" ON public.meatspace_likes;
DROP POLICY IF EXISTS "Users can unlike posts" ON public.meatspace_likes;

CREATE POLICY "Users can like posts"
  ON public.meatspace_likes FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can unlike posts"
  ON public.meatspace_likes FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- meatspace_comments table
DROP POLICY IF EXISTS "Users can create comments" ON public.meatspace_comments;
DROP POLICY IF EXISTS "Users can delete own comments" ON public.meatspace_comments;

CREATE POLICY "Users can create comments"
  ON public.meatspace_comments FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can delete own comments"
  ON public.meatspace_comments FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- notifications table
DROP POLICY IF EXISTS "Users can view own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users can update own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users can delete own notifications" ON public.notifications;

CREATE POLICY "Users can view own notifications"
  ON public.notifications FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can update own notifications"
  ON public.notifications FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can delete own notifications"
  ON public.notifications FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- group_chats table
DROP POLICY IF EXISTS "Users can view groups they are members of" ON public.group_chats;
DROP POLICY IF EXISTS "Authenticated users can create groups" ON public.group_chats;
DROP POLICY IF EXISTS "Group admins can update groups" ON public.group_chats;

CREATE POLICY "Users can view groups they are members of"
  ON public.group_chats FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.group_members
      WHERE group_members.group_id = group_chats.id
      AND group_members.user_id = (select auth.uid())
    )
  );

CREATE POLICY "Authenticated users can create groups"
  ON public.group_chats FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = created_by);

CREATE POLICY "Group admins can update groups"
  ON public.group_chats FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.group_members
      WHERE group_members.group_id = group_chats.id
      AND group_members.user_id = (select auth.uid())
      AND group_members.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.group_members
      WHERE group_members.group_id = group_chats.id
      AND group_members.user_id = (select auth.uid())
      AND group_members.role = 'admin'
    )
  );

-- group_members table
DROP POLICY IF EXISTS "Users can view group members of their groups" ON public.group_members;
DROP POLICY IF EXISTS "Group admins can add members" ON public.group_members;

CREATE POLICY "Users can view group members of their groups"
  ON public.group_members FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.group_members gm
      WHERE gm.group_id = group_members.group_id
      AND gm.user_id = (select auth.uid())
    )
  );

CREATE POLICY "Group admins can add members"
  ON public.group_members FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.group_members gm
      WHERE gm.group_id = group_members.group_id
      AND gm.user_id = (select auth.uid())
      AND gm.role = 'admin'
    )
  );

-- group_messages table
DROP POLICY IF EXISTS "Group members can view messages" ON public.group_messages;
DROP POLICY IF EXISTS "Group members can send messages" ON public.group_messages;

CREATE POLICY "Group members can view messages"
  ON public.group_messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.group_members
      WHERE group_members.group_id = group_messages.group_id
      AND group_members.user_id = (select auth.uid())
    )
  );

CREATE POLICY "Group members can send messages"
  ON public.group_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    (select auth.uid()) = sender_id
    AND EXISTS (
      SELECT 1 FROM public.group_members
      WHERE group_members.group_id = group_messages.group_id
      AND group_members.user_id = (select auth.uid())
    )
  );

-- stories table
DROP POLICY IF EXISTS "Users can view stories from friends" ON public.stories;
DROP POLICY IF EXISTS "Users can create own stories" ON public.stories;
DROP POLICY IF EXISTS "Users can delete own stories" ON public.stories;

CREATE POLICY "Users can view stories from friends"
  ON public.stories FOR SELECT
  TO authenticated
  USING (
    user_id = (select auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.friends
      WHERE ((friends.user1_id = (select auth.uid()) AND friends.user2_id = stories.user_id)
      OR (friends.user2_id = (select auth.uid()) AND friends.user1_id = stories.user_id))
      AND friends.status = 'accepted'
    )
  );

CREATE POLICY "Users can create own stories"
  ON public.stories FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can delete own stories"
  ON public.stories FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- story_views table
DROP POLICY IF EXISTS "Story owners can view who viewed" ON public.story_views;
DROP POLICY IF EXISTS "Users can record story views" ON public.story_views;

CREATE POLICY "Story owners can view who viewed"
  ON public.story_views FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.stories
      WHERE stories.id = story_views.story_id
      AND stories.user_id = (select auth.uid())
    )
  );

CREATE POLICY "Users can record story views"
  ON public.story_views FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = viewer_id);

-- activity_feed table
DROP POLICY IF EXISTS "Users can view own activity feed" ON public.activity_feed;

CREATE POLICY "Users can view own activity feed"
  ON public.activity_feed FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- user_blocks table
DROP POLICY IF EXISTS "Users can view own blocks" ON public.user_blocks;
DROP POLICY IF EXISTS "Users can block others" ON public.user_blocks;
DROP POLICY IF EXISTS "Users can unblock others" ON public.user_blocks;

CREATE POLICY "Users can view own blocks"
  ON public.user_blocks FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = blocker_id);

CREATE POLICY "Users can block others"
  ON public.user_blocks FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = blocker_id);

CREATE POLICY "Users can unblock others"
  ON public.user_blocks FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = blocker_id);

-- user_reports table
DROP POLICY IF EXISTS "Users can view own reports" ON public.user_reports;
DROP POLICY IF EXISTS "Users can report others" ON public.user_reports;

CREATE POLICY "Users can view own reports"
  ON public.user_reports FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = reporter_id);

CREATE POLICY "Users can report others"
  ON public.user_reports FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = reporter_id);

-- user_interests table
DROP POLICY IF EXISTS "Users can manage own interests" ON public.user_interests;
DROP POLICY IF EXISTS "Users can delete own interests" ON public.user_interests;

CREATE POLICY "Users can manage own interests"
  ON public.user_interests FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can delete own interests"
  ON public.user_interests FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- events table
DROP POLICY IF EXISTS "Users can create events" ON public.events;
DROP POLICY IF EXISTS "Event creators can update events" ON public.events;

CREATE POLICY "Users can create events"
  ON public.events FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = creator_id);

CREATE POLICY "Event creators can update events"
  ON public.events FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = creator_id)
  WITH CHECK ((select auth.uid()) = creator_id);

-- event_attendees table
DROP POLICY IF EXISTS "Users can RSVP to events" ON public.event_attendees;
DROP POLICY IF EXISTS "Users can update own RSVP" ON public.event_attendees;

CREATE POLICY "Users can RSVP to events"
  ON public.event_attendees FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can update own RSVP"
  ON public.event_attendees FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- check_in_history table
DROP POLICY IF EXISTS "Users can view own check-in history" ON public.check_in_history;
DROP POLICY IF EXISTS "Users can create check-ins" ON public.check_in_history;

CREATE POLICY "Users can view own check-in history"
  ON public.check_in_history FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can create check-ins"
  ON public.check_in_history FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

-- streaks table
DROP POLICY IF EXISTS "Users can view own streak" ON public.streaks;
DROP POLICY IF EXISTS "Users can create own streak" ON public.streaks;
DROP POLICY IF EXISTS "Users can update own streak" ON public.streaks;

CREATE POLICY "Users can view own streak"
  ON public.streaks FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can create own streak"
  ON public.streaks FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can update own streak"
  ON public.streaks FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- friend_categories table
DROP POLICY IF EXISTS "Users can view own categories" ON public.friend_categories;
DROP POLICY IF EXISTS "Users can create own categories" ON public.friend_categories;
DROP POLICY IF EXISTS "Users can update own categories" ON public.friend_categories;
DROP POLICY IF EXISTS "Users can delete own categories" ON public.friend_categories;

CREATE POLICY "Users can view own categories"
  ON public.friend_categories FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can create own categories"
  ON public.friend_categories FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can update own categories"
  ON public.friend_categories FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can delete own categories"
  ON public.friend_categories FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- friend_category_members table
DROP POLICY IF EXISTS "Users can view own category members" ON public.friend_category_members;
DROP POLICY IF EXISTS "Users can add to own categories" ON public.friend_category_members;
DROP POLICY IF EXISTS "Users can remove from own categories" ON public.friend_category_members;

CREATE POLICY "Users can view own category members"
  ON public.friend_category_members FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.friend_categories
      WHERE friend_categories.id = friend_category_members.category_id
      AND friend_categories.user_id = (select auth.uid())
    )
  );

CREATE POLICY "Users can add to own categories"
  ON public.friend_category_members FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.friend_categories
      WHERE friend_categories.id = friend_category_members.category_id
      AND friend_categories.user_id = (select auth.uid())
    )
  );

CREATE POLICY "Users can remove from own categories"
  ON public.friend_category_members FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.friend_categories
      WHERE friend_categories.id = friend_category_members.category_id
      AND friend_categories.user_id = (select auth.uid())
    )
  );

-- login_sessions table
DROP POLICY IF EXISTS "Users can view own sessions" ON public.login_sessions;
DROP POLICY IF EXISTS "Users can create own sessions" ON public.login_sessions;
DROP POLICY IF EXISTS "Users can delete own sessions" ON public.login_sessions;

CREATE POLICY "Users can view own sessions"
  ON public.login_sessions FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can create own sessions"
  ON public.login_sessions FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can delete own sessions"
  ON public.login_sessions FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- two_factor_auth table
DROP POLICY IF EXISTS "Users can view own 2FA settings" ON public.two_factor_auth;
DROP POLICY IF EXISTS "Users can manage own 2FA" ON public.two_factor_auth;
DROP POLICY IF EXISTS "Users can update own 2FA" ON public.two_factor_auth;

CREATE POLICY "Users can view own 2FA settings"
  ON public.two_factor_auth FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can manage own 2FA"
  ON public.two_factor_auth FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can update own 2FA"
  ON public.two_factor_auth FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- =====================================================
-- PART 3: FIX OVERLY PERMISSIVE POLICIES
-- =====================================================

-- activity_feed: Restrict system-created items
DROP POLICY IF EXISTS "System can create activity feed items" ON public.activity_feed;

CREATE POLICY "Users can create activity feed items"
  ON public.activity_feed FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = actor_id);

-- message_attachments: Validate user owns the message
DROP POLICY IF EXISTS "Users can add message attachments" ON public.message_attachments;

CREATE POLICY "Users can add message attachments"
  ON public.message_attachments FOR INSERT
  TO authenticated
  WITH CHECK (
    (message_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.messages
      WHERE messages.id = message_attachments.message_id
      AND messages.sender_id = (select auth.uid())
    ))
    OR
    (group_message_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.group_messages
      WHERE group_messages.id = message_attachments.group_message_id
      AND group_messages.sender_id = (select auth.uid())
    ))
  );

-- notifications: System can insert but with validation
DROP POLICY IF EXISTS "System can insert notifications" ON public.notifications;

CREATE POLICY "Users can create notifications"
  ON public.notifications FOR INSERT
  TO authenticated
  WITH CHECK (from_user_id IS NULL OR (select auth.uid()) = from_user_id);

-- user_badges: Restrict badge awards (should be done via service role)
DROP POLICY IF EXISTS "System can award badges" ON public.user_badges;

-- voice_messages: Validate user owns the message
DROP POLICY IF EXISTS "Users can add voice messages" ON public.voice_messages;

CREATE POLICY "Users can add voice messages"
  ON public.voice_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    (message_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.messages
      WHERE messages.id = voice_messages.message_id
      AND messages.sender_id = (select auth.uid())
    ))
    OR
    (group_message_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.group_messages
      WHERE group_messages.id = voice_messages.group_message_id
      AND group_messages.sender_id = (select auth.uid())
    ))
  );

-- =====================================================
-- PART 4: FIX FUNCTION SEARCH PATHS
-- =====================================================

ALTER FUNCTION public.calculate_distance(lat1 numeric, lon1 numeric, lat2 numeric, lon2 numeric)
  SET search_path = public, pg_temp;

ALTER FUNCTION public.calculate_call_duration()
  SET search_path = public, pg_temp;

ALTER FUNCTION public.cleanup_call_signals()
  SET search_path = public, pg_temp;

ALTER FUNCTION public.update_profile_subscription_tier()
  SET search_path = public, pg_temp;

ALTER FUNCTION public.update_updated_at_column()
  SET search_path = public, pg_temp;

ALTER FUNCTION public.update_post_likes_count()
  SET search_path = public, pg_temp;

ALTER FUNCTION public.update_post_comments_count()
  SET search_path = public, pg_temp;
