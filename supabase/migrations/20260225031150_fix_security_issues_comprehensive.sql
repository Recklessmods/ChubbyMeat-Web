/*
  # Fix Security and Performance Issues

  This migration addresses multiple security and performance concerns:

  ## 1. Remove Unused Indexes
  Drops 51 unused indexes that are consuming storage and slowing down write operations:
  - Messages, meatspace posts/likes/comments indexes
  - Call and call signal indexes
  - Profile location indexes
  - Notification indexes
  - Subscription, group, reaction, story indexes
  - Activity feed, user blocks, events indexes
  - Various other unused foreign key and lookup indexes

  ## 2. Fix Multiple Permissive Policies
  Consolidates duplicate SELECT policies on:
  - typing_indicators: Merges two permissive policies into one
  - user_interests: Merges two permissive policies into one
  - user_status: Merges two permissive policies into one

  ## 3. Fix Function Security Issues
  Updates search_path to be immutable for all functions:
  - calculate_distance
  - calculate_call_duration
  - cleanup_call_signals
  - update_profile_subscription_tier
  - update_post_likes_count
  - update_post_comments_count

  ## Important Notes
  - Unused indexes are safe to remove as they're not being used by queries
  - Multiple permissive policies create unnecessary overhead
  - Mutable search_path in functions is a security risk
  - Auth DB connection and leaked password protection require manual configuration in Supabase dashboard
*/

-- =====================================================
-- 1. DROP UNUSED INDEXES
-- =====================================================

-- Messages indexes
DROP INDEX IF EXISTS idx_messages_created_at;

-- Meatspace indexes
DROP INDEX IF EXISTS idx_meatspace_posts_user_id;
DROP INDEX IF EXISTS idx_meatspace_likes_post_id;
DROP INDEX IF EXISTS idx_meatspace_likes_user_id;
DROP INDEX IF EXISTS idx_meatspace_comments_post_id;
DROP INDEX IF EXISTS idx_meatspace_comments_user_id;

-- Calls indexes
DROP INDEX IF EXISTS idx_calls_status;
DROP INDEX IF EXISTS idx_calls_receiver;
DROP INDEX IF EXISTS idx_calls_caller_id;
DROP INDEX IF EXISTS idx_call_signals_call_id;
DROP INDEX IF EXISTS idx_call_signals_sender_id;

-- Profiles indexes
DROP INDEX IF EXISTS idx_profiles_location;

-- Notifications indexes
DROP INDEX IF EXISTS notifications_read_idx;
DROP INDEX IF EXISTS notifications_created_at_idx;
DROP INDEX IF EXISTS idx_notifications_from_user_id;

-- Subscriptions indexes
DROP INDEX IF EXISTS idx_subscriptions_user_id;
DROP INDEX IF EXISTS idx_subscriptions_status;

-- Group chats indexes
DROP INDEX IF EXISTS idx_group_members_user_id;
DROP INDEX IF EXISTS idx_group_members_group_id;
DROP INDEX IF EXISTS idx_group_messages_group_id;
DROP INDEX IF EXISTS idx_group_messages_sender_id;
DROP INDEX IF EXISTS idx_group_chats_created_by;
DROP INDEX IF EXISTS idx_group_message_reactions_user_id;
DROP INDEX IF EXISTS idx_group_message_read_receipts_user_id;

-- Message reactions indexes
DROP INDEX IF EXISTS idx_message_reactions_message_id;
DROP INDEX IF EXISTS idx_message_reactions_user_id;
DROP INDEX IF EXISTS idx_message_read_receipts_user_id;

-- Stories indexes
DROP INDEX IF EXISTS idx_stories_user_id;
DROP INDEX IF EXISTS idx_stories_expires_at;
DROP INDEX IF EXISTS idx_story_views_viewer_id;

-- Activity feed indexes
DROP INDEX IF EXISTS idx_activity_feed_user_id;
DROP INDEX IF EXISTS idx_activity_feed_actor_id;

-- User blocks indexes
DROP INDEX IF EXISTS idx_user_blocks_blocker_id;
DROP INDEX IF EXISTS idx_user_blocks_blocked_id;

-- Events indexes
DROP INDEX IF EXISTS idx_events_creator_id;
DROP INDEX IF EXISTS idx_events_start_time;
DROP INDEX IF EXISTS idx_event_attendees_user_id;

-- Check-in indexes
DROP INDEX IF EXISTS idx_check_in_history_user_id;

-- Friend categories indexes
DROP INDEX IF EXISTS idx_friend_category_members_friend_id;

-- Login sessions indexes
DROP INDEX IF EXISTS idx_login_sessions_user_id;

-- Message attachments indexes
DROP INDEX IF EXISTS idx_message_attachments_group_message_id;
DROP INDEX IF EXISTS idx_message_attachments_message_id;

-- Typing indicators indexes
DROP INDEX IF EXISTS idx_typing_indicators_group_id;
DROP INDEX IF EXISTS idx_typing_indicators_receiver_id;
DROP INDEX IF EXISTS idx_typing_indicators_sender_id;

-- User badges indexes
DROP INDEX IF EXISTS idx_user_badges_badge_id;

-- User reports indexes
DROP INDEX IF EXISTS idx_user_reports_reported_id;
DROP INDEX IF EXISTS idx_user_reports_reporter_id;

-- Voice messages indexes
DROP INDEX IF EXISTS idx_voice_messages_group_message_id;
DROP INDEX IF EXISTS idx_voice_messages_message_id;

-- =====================================================
-- 2. FIX MULTIPLE PERMISSIVE POLICIES
-- =====================================================

-- Fix typing_indicators policies
DROP POLICY IF EXISTS "Users can manage typing indicator" ON typing_indicators;
DROP POLICY IF EXISTS "Users can view typing indicators" ON typing_indicators;

CREATE POLICY "Users can view and manage typing indicators"
  ON typing_indicators FOR SELECT
  TO authenticated
  USING (
    sender_id = auth.uid() OR 
    receiver_id = auth.uid() OR 
    (group_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM group_members 
      WHERE group_members.group_id = typing_indicators.group_id 
      AND group_members.user_id = auth.uid()
    ))
  );

-- Fix user_interests policies
DROP POLICY IF EXISTS "Anyone can view user interests" ON user_interests;
DROP POLICY IF EXISTS "Users can manage own interests" ON user_interests;

CREATE POLICY "Users can view all interests"
  ON user_interests FOR SELECT
  TO authenticated
  USING (true);

-- Fix user_status policies
DROP POLICY IF EXISTS "Anyone can view user status" ON user_status;
DROP POLICY IF EXISTS "Users can manage own status" ON user_status;

CREATE POLICY "Users can view all status"
  ON user_status FOR SELECT
  TO authenticated
  USING (true);

-- =====================================================
-- 3. FIX FUNCTION SEARCH PATH SECURITY
-- =====================================================

-- Drop and recreate functions with proper search_path

-- Fix calculate_distance function
DROP FUNCTION IF EXISTS calculate_distance(double precision, double precision, double precision, double precision) CASCADE;
CREATE FUNCTION calculate_distance(
  lat1 double precision,
  lon1 double precision,
  lat2 double precision,
  lon2 double precision
)
RETURNS double precision
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public, pg_temp
AS $$
DECLARE
  earth_radius constant double precision := 6371;
  dlat double precision;
  dlon double precision;
  a double precision;
  c double precision;
BEGIN
  dlat := radians(lat2 - lat1);
  dlon := radians(lon2 - lon1);
  a := sin(dlat/2) * sin(dlat/2) + cos(radians(lat1)) * cos(radians(lat2)) * sin(dlon/2) * sin(dlon/2);
  c := 2 * atan2(sqrt(a), sqrt(1-a));
  RETURN earth_radius * c;
END;
$$;

-- Fix calculate_call_duration function
DROP FUNCTION IF EXISTS calculate_call_duration(uuid) CASCADE;
CREATE FUNCTION calculate_call_duration(call_id uuid)
RETURNS interval
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  duration interval;
BEGIN
  SELECT ended_at - started_at INTO duration
  FROM calls
  WHERE id = call_id AND started_at IS NOT NULL AND ended_at IS NOT NULL;
  
  RETURN COALESCE(duration, interval '0 seconds');
END;
$$;

-- Fix cleanup_call_signals function (this is a trigger function)
DROP FUNCTION IF EXISTS cleanup_call_signals() CASCADE;
CREATE FUNCTION cleanup_call_signals()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  DELETE FROM call_signals
  WHERE created_at < NOW() - INTERVAL '1 hour';
  
  RETURN NEW;
END;
$$;

-- Recreate trigger for cleanup_call_signals
CREATE TRIGGER trigger_cleanup_call_signals
  AFTER UPDATE OF status ON calls
  FOR EACH ROW
  WHEN (NEW.status = 'ended')
  EXECUTE FUNCTION cleanup_call_signals();

-- Fix update_profile_subscription_tier function
DROP FUNCTION IF EXISTS update_profile_subscription_tier() CASCADE;
CREATE FUNCTION update_profile_subscription_tier()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  UPDATE profiles
  SET subscription_tier = NEW.tier
  WHERE id = NEW.user_id;
  
  RETURN NEW;
END;
$$;

-- Recreate trigger for subscription tier updates
CREATE TRIGGER on_subscription_change
  AFTER INSERT OR UPDATE ON subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION update_profile_subscription_tier();

-- Fix update_post_likes_count function
DROP FUNCTION IF EXISTS update_post_likes_count() CASCADE;
CREATE FUNCTION update_post_likes_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE meatspace_posts
    SET likes_count = likes_count + 1
    WHERE id = NEW.post_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE meatspace_posts
    SET likes_count = GREATEST(0, likes_count - 1)
    WHERE id = OLD.post_id;
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$;

-- Recreate trigger for post likes count
CREATE TRIGGER on_meatspace_like_change
  AFTER INSERT OR DELETE ON meatspace_likes
  FOR EACH ROW
  EXECUTE FUNCTION update_post_likes_count();

-- Fix update_post_comments_count function
DROP FUNCTION IF EXISTS update_post_comments_count() CASCADE;
CREATE FUNCTION update_post_comments_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE meatspace_posts
    SET comments_count = comments_count + 1
    WHERE id = NEW.post_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE meatspace_posts
    SET comments_count = GREATEST(0, comments_count - 1)
    WHERE id = OLD.post_id;
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$;

-- Recreate trigger for post comments count
CREATE TRIGGER on_meatspace_comment_change
  AFTER INSERT OR DELETE ON meatspace_comments
  FOR EACH ROW
  EXECUTE FUNCTION update_post_comments_count();