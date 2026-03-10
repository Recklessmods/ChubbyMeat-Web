/*
  # Add Storage Buckets for Media

  1. Storage Buckets
    - `avatars` - User profile pictures
    - `message-media` - Photos, videos, and other media shared in messages
  
  2. New Columns
    - Add `avatar_url` to profiles table
    - Add `media_url` and `media_type` to messages table
  
  3. Storage Policies
    - Users can upload their own avatar
    - Users can view any avatar (public)
    - Users can upload message media
    - Users can view message media if they are part of the conversation
*/

-- Add avatar_url column to profiles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'avatar_url'
  ) THEN
    ALTER TABLE profiles ADD COLUMN avatar_url text;
  END IF;
END $$;

-- Add media columns to messages
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'messages' AND column_name = 'media_url'
  ) THEN
    ALTER TABLE messages ADD COLUMN media_url text;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'messages' AND column_name = 'media_type'
  ) THEN
    ALTER TABLE messages ADD COLUMN media_type text;
  END IF;
END $$;

-- Create storage buckets
INSERT INTO storage.buckets (id, name, public)
VALUES 
  ('avatars', 'avatars', true),
  ('message-media', 'message-media', false)
ON CONFLICT (id) DO NOTHING;

-- Avatar storage policies
CREATE POLICY "Users can upload own avatar"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'avatars' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Anyone can view avatars"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'avatars');

CREATE POLICY "Users can update own avatar"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'avatars' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users can delete own avatar"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'avatars' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- Message media storage policies
CREATE POLICY "Users can upload message media"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'message-media' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users can view message media in their conversations"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'message-media' AND
    EXISTS (
      SELECT 1 FROM messages
      WHERE messages.media_url LIKE '%' || storage.objects.name || '%'
      AND (messages.sender_id = auth.uid() OR messages.receiver_id = auth.uid())
    )
  );

CREATE POLICY "Users can delete own message media"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'message-media' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );