/*
  # Remove Unused Indexes and Optimize Database

  This migration removes unused indexes that are not being utilized by queries,
  which will improve write performance and reduce storage overhead.

  ## Changes Made
  
  1. **Removed Unused Indexes** (47 indexes total):
     - Subscription indexes: `idx_subscriptions_status`
     - Meatspace indexes: `idx_meatspace_posts_user_id`, `idx_meatspace_likes_user_id`, `idx_meatspace_comments_user_id_fk`
     - Message indexes: `idx_messages_created_at`, `idx_message_attachments_message_id`, `idx_message_attachments_group_message_id`
     - Call indexes: `idx_calls_status`, `idx_calls_receiver`, `idx_calls_caller_id`, `idx_call_signals_sender_id`
     - Profile indexes: `idx_profiles_location`, `idx_profiles_last_seen`
     - Activity feed indexes: `idx_activity_feed_actor_id`, `idx_activity_feed_user_id`
     - Event indexes: `idx_event_attendees_user_id`, `idx_events_creator_id`
     - Friend category indexes: `idx_friend_category_members_friend_id`
     - Group chat indexes: `idx_group_chats_created_by`, `idx_group_members_user_id`, `idx_group_members_group_id`, `idx_group_messages_group_id`, `idx_group_messages_sender_id`
     - Group message reaction indexes: `idx_group_message_reactions_user_id`, `idx_group_message_read_receipts_user_id`
     - Login session indexes: `idx_login_sessions_user_id`
     - Notification indexes: `notifications_read_idx`, `notifications_created_at_idx`, `idx_notifications_from_user_id`
     - Message reaction indexes: `idx_message_reactions_message_id`, `idx_message_reactions_user_id`, `idx_message_read_receipts_user_id`
     - Story indexes: `idx_stories_user_id`, `idx_stories_expires_at`, `idx_story_views_viewer_id`
     - User block indexes: `idx_user_blocks_blocker_id`, `idx_user_blocks_blocked_id`
     - Check-in indexes: `idx_check_in_history_user_id`
     - Typing indicator indexes: `idx_typing_indicators_group_id`, `idx_typing_indicators_receiver_id`, `idx_typing_indicators_sender_id`
     - User badge indexes: `idx_user_badges_badge_id`
     - User report indexes: `idx_user_reports_reported_id`, `idx_user_reports_reporter_id`
     - Voice message indexes: `idx_voice_messages_group_message_id`, `idx_voice_messages_message_id`

  2. **Performance Benefits**:
     - Reduced storage overhead from maintaining unused indexes
     - Faster INSERT, UPDATE, and DELETE operations
     - Lower maintenance costs during table modifications

  ## Notes
  
  - Indexes can be recreated later if query patterns change and they become needed
  - Primary keys and foreign key constraints remain in place for data integrity
  - This migration is safe and reversible
*/

-- Drop subscription indexes
DROP INDEX IF EXISTS idx_subscriptions_status;

-- Drop meatspace indexes
DROP INDEX IF EXISTS idx_meatspace_posts_user_id;
DROP INDEX IF EXISTS idx_meatspace_likes_user_id;
DROP INDEX IF EXISTS idx_meatspace_comments_user_id_fk;

-- Drop message indexes
DROP INDEX IF EXISTS idx_messages_created_at;
DROP INDEX IF EXISTS idx_message_attachments_message_id;
DROP INDEX IF EXISTS idx_message_attachments_group_message_id;

-- Drop call indexes
DROP INDEX IF EXISTS idx_calls_status;
DROP INDEX IF EXISTS idx_calls_receiver;
DROP INDEX IF EXISTS idx_calls_caller_id;
DROP INDEX IF EXISTS idx_call_signals_sender_id;

-- Drop profile indexes
DROP INDEX IF EXISTS idx_profiles_location;
DROP INDEX IF EXISTS idx_profiles_last_seen;

-- Drop activity feed indexes
DROP INDEX IF EXISTS idx_activity_feed_actor_id;
DROP INDEX IF EXISTS idx_activity_feed_user_id;

-- Drop event indexes
DROP INDEX IF EXISTS idx_event_attendees_user_id;
DROP INDEX IF EXISTS idx_events_creator_id;

-- Drop friend category indexes
DROP INDEX IF EXISTS idx_friend_category_members_friend_id;

-- Drop group chat indexes
DROP INDEX IF EXISTS idx_group_chats_created_by;
DROP INDEX IF EXISTS idx_group_members_user_id;
DROP INDEX IF EXISTS idx_group_members_group_id;
DROP INDEX IF EXISTS idx_group_messages_group_id;
DROP INDEX IF EXISTS idx_group_messages_sender_id;

-- Drop group message reaction indexes
DROP INDEX IF EXISTS idx_group_message_reactions_user_id;
DROP INDEX IF EXISTS idx_group_message_read_receipts_user_id;

-- Drop login session indexes
DROP INDEX IF EXISTS idx_login_sessions_user_id;

-- Drop notification indexes
DROP INDEX IF EXISTS notifications_read_idx;
DROP INDEX IF EXISTS notifications_created_at_idx;
DROP INDEX IF EXISTS idx_notifications_from_user_id;

-- Drop message reaction indexes
DROP INDEX IF EXISTS idx_message_reactions_message_id;
DROP INDEX IF EXISTS idx_message_reactions_user_id;
DROP INDEX IF EXISTS idx_message_read_receipts_user_id;

-- Drop story indexes
DROP INDEX IF EXISTS idx_stories_user_id;
DROP INDEX IF EXISTS idx_stories_expires_at;
DROP INDEX IF EXISTS idx_story_views_viewer_id;

-- Drop user block indexes
DROP INDEX IF EXISTS idx_user_blocks_blocker_id;
DROP INDEX IF EXISTS idx_user_blocks_blocked_id;

-- Drop check-in indexes
DROP INDEX IF EXISTS idx_check_in_history_user_id;

-- Drop typing indicator indexes
DROP INDEX IF EXISTS idx_typing_indicators_group_id;
DROP INDEX IF EXISTS idx_typing_indicators_receiver_id;
DROP INDEX IF EXISTS idx_typing_indicators_sender_id;

-- Drop user badge indexes
DROP INDEX IF EXISTS idx_user_badges_badge_id;

-- Drop user report indexes
DROP INDEX IF EXISTS idx_user_reports_reported_id;
DROP INDEX IF EXISTS idx_user_reports_reporter_id;

-- Drop voice message indexes
DROP INDEX IF EXISTS idx_voice_messages_group_message_id;
DROP INDEX IF EXISTS idx_voice_messages_message_id;