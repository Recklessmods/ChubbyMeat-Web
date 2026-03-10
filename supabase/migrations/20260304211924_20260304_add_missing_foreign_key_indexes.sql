/*
  # Add Missing Indexes for Foreign Keys
  
  Creates indexes on all unindexed foreign key columns to improve
  JOIN query performance and prevent sequential scans.
*/

CREATE INDEX IF NOT EXISTS idx_activity_feed_user_id ON public.activity_feed(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_feed_actor_id ON public.activity_feed(actor_id);
CREATE INDEX IF NOT EXISTS idx_call_signals_call_id ON public.call_signals(call_id);
CREATE INDEX IF NOT EXISTS idx_call_signals_sender_id ON public.call_signals(sender_id);
CREATE INDEX IF NOT EXISTS idx_calls_caller_id ON public.calls(caller_id);
CREATE INDEX IF NOT EXISTS idx_calls_receiver_id ON public.calls(receiver_id);
CREATE INDEX IF NOT EXISTS idx_check_in_history_user_id ON public.check_in_history(user_id);
CREATE INDEX IF NOT EXISTS idx_community_rooms_created_by ON public.community_rooms(created_by);
CREATE INDEX IF NOT EXISTS idx_disappearing_messages_user2 ON public.disappearing_messages_settings(user2_id);
CREATE INDEX IF NOT EXISTS idx_event_attendees_user_id ON public.event_attendees(user_id);
CREATE INDEX IF NOT EXISTS idx_events_creator_id ON public.events(creator_id);
CREATE INDEX IF NOT EXISTS idx_friend_category_members_friend ON public.friend_category_members(friend_id);
CREATE INDEX IF NOT EXISTS idx_group_chats_created_by ON public.group_chats(created_by);
CREATE INDEX IF NOT EXISTS idx_group_members_user_id ON public.group_members(user_id);
CREATE INDEX IF NOT EXISTS idx_group_message_reactions_user ON public.group_message_reactions(user_id);
CREATE INDEX IF NOT EXISTS idx_group_message_read_receipts_user ON public.group_message_read_receipts(user_id);
CREATE INDEX IF NOT EXISTS idx_group_messages_group_id ON public.group_messages(group_id);
CREATE INDEX IF NOT EXISTS idx_group_messages_sender_id ON public.group_messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_login_sessions_user_id ON public.login_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_meatspace_comments_post_id ON public.meatspace_comments(post_id);
CREATE INDEX IF NOT EXISTS idx_meatspace_comments_user_id ON public.meatspace_comments(user_id);
CREATE INDEX IF NOT EXISTS idx_meatspace_likes_user_id ON public.meatspace_likes(user_id);
CREATE INDEX IF NOT EXISTS idx_meatspace_reactions_user_id ON public.meatspace_reactions(user_id);
CREATE INDEX IF NOT EXISTS idx_message_attachments_message ON public.message_attachments(message_id);
CREATE INDEX IF NOT EXISTS idx_message_attachments_group_msg ON public.message_attachments(group_message_id);
CREATE INDEX IF NOT EXISTS idx_message_edits_edited_by ON public.message_edits(edited_by);
CREATE INDEX IF NOT EXISTS idx_message_pins_pinned_by ON public.message_pins(pinned_by);
CREATE INDEX IF NOT EXISTS idx_message_reactions_user_id ON public.message_reactions(user_id);
CREATE INDEX IF NOT EXISTS idx_message_read_receipts_user ON public.message_read_receipts(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_from_user ON public.notifications(from_user_id);
CREATE INDEX IF NOT EXISTS idx_photo_verifications_reviewed_by ON public.photo_verifications(reviewed_by);
CREATE INDEX IF NOT EXISTS idx_profile_customization_background ON public.profile_customization(background_item_id);
CREATE INDEX IF NOT EXISTS idx_profile_customization_border ON public.profile_customization(border_item_id);
CREATE INDEX IF NOT EXISTS idx_profile_customization_effect ON public.profile_customization(effect_item_id);
CREATE INDEX IF NOT EXISTS idx_profile_customization_frame ON public.profile_customization(frame_item_id);
CREATE INDEX IF NOT EXISTS idx_profile_customization_theme ON public.profile_customization(theme_item_id);
CREATE INDEX IF NOT EXISTS idx_room_members_user_id ON public.room_members(user_id);
CREATE INDEX IF NOT EXISTS idx_room_messages_room_id ON public.room_messages(room_id);
CREATE INDEX IF NOT EXISTS idx_room_messages_user_id ON public.room_messages(user_id);
CREATE INDEX IF NOT EXISTS idx_stories_user_id ON public.stories(user_id);
CREATE INDEX IF NOT EXISTS idx_story_views_viewer_id ON public.story_views(viewer_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON public.subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_typing_indicators_group ON public.typing_indicators(group_id);
CREATE INDEX IF NOT EXISTS idx_typing_indicators_receiver ON public.typing_indicators(receiver_id);
CREATE INDEX IF NOT EXISTS idx_typing_indicators_sender ON public.typing_indicators(sender_id);
CREATE INDEX IF NOT EXISTS idx_user_badges_badge_id ON public.user_badges(badge_id);
CREATE INDEX IF NOT EXISTS idx_user_blocks_blocked_id ON public.user_blocks(blocked_id);
CREATE INDEX IF NOT EXISTS idx_user_reports_reporter_id ON public.user_reports(reporter_id);
CREATE INDEX IF NOT EXISTS idx_user_reports_reported_id ON public.user_reports(reported_id);
CREATE INDEX IF NOT EXISTS idx_voice_messages_message ON public.voice_messages(message_id);
CREATE INDEX IF NOT EXISTS idx_voice_messages_group_msg ON public.voice_messages(group_message_id);
