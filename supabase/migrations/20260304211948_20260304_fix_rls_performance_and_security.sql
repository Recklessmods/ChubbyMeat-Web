/*
  # Fix RLS Policy Performance and Security Issues
  
  1. Replace direct auth.uid() calls with (select auth.uid())
     - Fixes re-evaluation issue for each row
  
  2. Consolidate duplicate policies
     - Remove redundant policies
  
  3. Fix overly permissive policies
     - Add proper authorization checks
*/

-- Fix meatspace_posts policies
DROP POLICY IF EXISTS "Users can create posts" ON public.meatspace_posts;
DROP POLICY IF EXISTS "Users can create their own posts" ON public.meatspace_posts;
DROP POLICY IF EXISTS "Users can update their own posts" ON public.meatspace_posts;
DROP POLICY IF EXISTS "Users can delete their own posts" ON public.meatspace_posts;
DROP POLICY IF EXISTS "Users can delete own posts" ON public.meatspace_posts;
DROP POLICY IF EXISTS "Anyone can view posts" ON public.meatspace_posts;
DROP POLICY IF EXISTS "Public posts visible to all authenticated users" ON public.meatspace_posts;

CREATE POLICY "Users can create posts"
  ON public.meatspace_posts FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can update own posts"
  ON public.meatspace_posts FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can delete own posts"
  ON public.meatspace_posts FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Anyone can view posts"
  ON public.meatspace_posts FOR SELECT
  TO authenticated
  USING (true);

-- Update typing_indicators policies
DROP POLICY IF EXISTS "Users can insert their own typing status" ON public.typing_indicators;
DROP POLICY IF EXISTS "Users can delete their own typing status" ON public.typing_indicators;
DROP POLICY IF EXISTS "Users can view typing indicators in their chats" ON public.typing_indicators;
DROP POLICY IF EXISTS "Users can view and manage typing indicators" ON public.typing_indicators;

CREATE POLICY "Users can insert typing status"
  ON public.typing_indicators FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = sender_id);

CREATE POLICY "Users can delete typing status"
  ON public.typing_indicators FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = sender_id);

CREATE POLICY "Users can view typing indicators"
  ON public.typing_indicators FOR SELECT
  TO authenticated
  USING (
    (select auth.uid()) = sender_id OR
    (select auth.uid()) = receiver_id OR
    EXISTS (
      SELECT 1 FROM public.group_members
      WHERE group_members.user_id = (select auth.uid())
      AND group_members.group_id = typing_indicators.group_id
    )
  );

-- Fix community_rooms policies
DROP POLICY IF EXISTS "Users can view rooms they are members of" ON public.community_rooms;
DROP POLICY IF EXISTS "Public rooms are viewable by authenticated users" ON public.community_rooms;

CREATE POLICY "Users can view rooms"
  ON public.community_rooms FOR SELECT
  TO authenticated
  USING (
    is_public = true OR
    EXISTS (
      SELECT 1 FROM public.room_members
      WHERE room_members.room_id = community_rooms.id
      AND room_members.user_id = (select auth.uid())
    )
  );

-- Fix room_members policies
DROP POLICY IF EXISTS "Users can join public rooms" ON public.room_members;
DROP POLICY IF EXISTS "Users can view their room memberships" ON public.room_members;

CREATE POLICY "Users can join rooms"
  ON public.room_members FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can view memberships"
  ON public.room_members FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- Fix room_messages policies
DROP POLICY IF EXISTS "Room members can view messages" ON public.room_messages;
DROP POLICY IF EXISTS "Users can send messages to rooms they joined" ON public.room_messages;

CREATE POLICY "Room members can view messages"
  ON public.room_messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.room_members
      WHERE room_members.room_id = room_messages.room_id
      AND room_members.user_id = (select auth.uid())
    )
  );

CREATE POLICY "Users can send messages"
  ON public.room_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    (select auth.uid()) = user_id AND
    EXISTS (
      SELECT 1 FROM public.room_members
      WHERE room_members.room_id = room_messages.room_id
      AND room_members.user_id = (select auth.uid())
    )
  );

-- Fix meatspace_reactions policies
DROP POLICY IF EXISTS "Users can add reactions" ON public.meatspace_reactions;
DROP POLICY IF EXISTS "Users can remove their reactions" ON public.meatspace_reactions;

CREATE POLICY "Users can add reactions"
  ON public.meatspace_reactions FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can remove reactions"
  ON public.meatspace_reactions FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- Fix user_followers policies
DROP POLICY IF EXISTS "Users can follow others" ON public.user_followers;
DROP POLICY IF EXISTS "Users can unfollow" ON public.user_followers;

CREATE POLICY "Users can follow others"
  ON public.user_followers FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = follower_id);

CREATE POLICY "Users can unfollow"
  ON public.user_followers FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = follower_id);

-- Fix daily_upload_rewards policies
DROP POLICY IF EXISTS "Users can view their own rewards" ON public.daily_upload_rewards;
DROP POLICY IF EXISTS "Users can update their own rewards" ON public.daily_upload_rewards;
DROP POLICY IF EXISTS "Users can claim their own rewards" ON public.daily_upload_rewards;

CREATE POLICY "Users can view rewards"
  ON public.daily_upload_rewards FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can update rewards"
  ON public.daily_upload_rewards FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- Fix profile_tags policies
DROP POLICY IF EXISTS "Users can insert own profile tags" ON public.profile_tags;
DROP POLICY IF EXISTS "Users can update own profile tags" ON public.profile_tags;
DROP POLICY IF EXISTS "Users can delete own profile tags" ON public.profile_tags;

CREATE POLICY "Users can manage tags"
  ON public.profile_tags FOR ALL
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- Fix profile_interests policies
DROP POLICY IF EXISTS "Users can insert own profile interests" ON public.profile_interests;
DROP POLICY IF EXISTS "Users can update own profile interests" ON public.profile_interests;
DROP POLICY IF EXISTS "Users can delete own profile interests" ON public.profile_interests;

CREATE POLICY "Users can manage interests"
  ON public.profile_interests FOR ALL
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- Fix user_wallet policies
DROP POLICY IF EXISTS "Users can view own wallet" ON public.user_wallet;
DROP POLICY IF EXISTS "Users can update own wallet" ON public.user_wallet;
DROP POLICY IF EXISTS "Users can insert own wallet" ON public.user_wallet;

CREATE POLICY "Users can view wallet"
  ON public.user_wallet FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can manage wallet"
  ON public.user_wallet FOR ALL
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- Fix user_inventory policies
DROP POLICY IF EXISTS "Users can insert own inventory" ON public.user_inventory;
DROP POLICY IF EXISTS "Users can update own inventory" ON public.user_inventory;
DROP POLICY IF EXISTS "Users can delete own inventory" ON public.user_inventory;

CREATE POLICY "Users can manage inventory"
  ON public.user_inventory FOR ALL
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- Fix profile_customization policies
DROP POLICY IF EXISTS "Users can insert own customization" ON public.profile_customization;
DROP POLICY IF EXISTS "Users can update own customization" ON public.profile_customization;

CREATE POLICY "Users can manage customization"
  ON public.profile_customization FOR ALL
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- Fix currency_transactions policies
DROP POLICY IF EXISTS "Users can insert own transactions" ON public.currency_transactions;
DROP POLICY IF EXISTS "Users can view own transactions" ON public.currency_transactions;

CREATE POLICY "Users can view transactions"
  ON public.currency_transactions FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can insert transactions"
  ON public.currency_transactions FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

-- Fix message_edits policies
DROP POLICY IF EXISTS "Users can insert edit history for own messages" ON public.message_edits;
DROP POLICY IF EXISTS "Users can view edit history of their messages" ON public.message_edits;

CREATE POLICY "Users can manage message edits"
  ON public.message_edits FOR ALL
  TO authenticated
  USING ((select auth.uid()) = edited_by)
  WITH CHECK ((select auth.uid()) = edited_by);

-- Fix message_pins policies
DROP POLICY IF EXISTS "Users can pin messages in their conversations" ON public.message_pins;
DROP POLICY IF EXISTS "Users can unpin messages they pinned" ON public.message_pins;
DROP POLICY IF EXISTS "Users can view pins in their conversations" ON public.message_pins;

CREATE POLICY "Users can manage message pins"
  ON public.message_pins FOR ALL
  TO authenticated
  USING ((select auth.uid()) = pinned_by)
  WITH CHECK ((select auth.uid()) = pinned_by);

-- Fix disappearing_messages_settings policies
DROP POLICY IF EXISTS "Users can insert disappearing settings for their conversations" ON public.disappearing_messages_settings;
DROP POLICY IF EXISTS "Users can update disappearing settings for their conversations" ON public.disappearing_messages_settings;
DROP POLICY IF EXISTS "Users can view disappearing settings for their conversations" ON public.disappearing_messages_settings;

CREATE POLICY "Users can manage disappearing settings"
  ON public.disappearing_messages_settings FOR ALL
  TO authenticated
  USING ((select auth.uid()) = user1_id OR (select auth.uid()) = user2_id)
  WITH CHECK ((select auth.uid()) = user1_id OR (select auth.uid()) = user2_id);

-- Fix phone_verifications policies
DROP POLICY IF EXISTS "Users can insert own phone verifications" ON public.phone_verifications;
DROP POLICY IF EXISTS "Users can update own phone verifications" ON public.phone_verifications;
DROP POLICY IF EXISTS "Users can view own phone verifications" ON public.phone_verifications;

CREATE POLICY "Users can manage phone verifications"
  ON public.phone_verifications FOR ALL
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- Fix photo_verifications policies
DROP POLICY IF EXISTS "Users can insert own photo verifications" ON public.photo_verifications;
DROP POLICY IF EXISTS "Users can view own photo verifications" ON public.photo_verifications;

CREATE POLICY "Users can manage photo verifications"
  ON public.photo_verifications FOR ALL
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- Fix verification_badges policies
DROP POLICY IF EXISTS "Users can insert own verification badges" ON public.verification_badges;
DROP POLICY IF EXISTS "Users can update own verification badges" ON public.verification_badges;

CREATE POLICY "Users can manage verification badges"
  ON public.verification_badges FOR ALL
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- Fix link_previews overly permissive policy
DROP POLICY IF EXISTS "Authenticated users can insert link previews" ON public.link_previews;

CREATE POLICY "Authenticated users can insert link previews"
  ON public.link_previews FOR INSERT
  TO authenticated
  WITH CHECK (url IS NOT NULL AND url != '');

-- Fix user_points overly permissive policy
DROP POLICY IF EXISTS "System can update points" ON public.user_points;

CREATE POLICY "Users can view own points"
  ON public.user_points FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "System can update points"
  ON public.user_points FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- Fix user_badges duplicate policies
DROP POLICY IF EXISTS "Badges visible to all authenticated users" ON public.user_badges;
DROP POLICY IF EXISTS "Anyone can view badges" ON public.user_badges;

CREATE POLICY "Anyone can view badges"
  ON public.user_badges FOR SELECT
  TO authenticated
  USING (true);
