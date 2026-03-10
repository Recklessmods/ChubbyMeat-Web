/*
  # Add New Features Schema

  1. Updates
    - Add `avatar_url` column to profiles table for profile pictures
    - Add new settings columns to user_settings table:
      - `language` (text) - User's preferred language
      - `timezone` (text) - User's timezone
      - `show_online_status` (boolean) - Show/hide online status
      - `show_current_activity` (boolean) - Show/hide current activity
      - `status_timeout` (integer) - Auto away timeout in seconds
      - `hardware_acceleration` (boolean) - GPU acceleration
      - `developer_mode` (boolean) - Developer tools
      - `debug_logging` (boolean) - Debug logging
    - Add `media_url` and `media_type` columns to messages table for media support

  2. Storage
    - Create storage buckets for avatars and message media

  3. Security
    - Update RLS policies for storage buckets
*/

-- Add avatar_url to profiles if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'avatar_url'
  ) THEN
    ALTER TABLE profiles ADD COLUMN avatar_url text;
  END IF;
END $$;

-- Add new settings columns to user_settings
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_settings' AND column_name = 'language'
  ) THEN
    ALTER TABLE user_settings ADD COLUMN language text DEFAULT 'en-US';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_settings' AND column_name = 'timezone'
  ) THEN
    ALTER TABLE user_settings ADD COLUMN timezone text DEFAULT 'America/New_York';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_settings' AND column_name = 'show_online_status'
  ) THEN
    ALTER TABLE user_settings ADD COLUMN show_online_status boolean DEFAULT true;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_settings' AND column_name = 'show_current_activity'
  ) THEN
    ALTER TABLE user_settings ADD COLUMN show_current_activity boolean DEFAULT true;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_settings' AND column_name = 'status_timeout'
  ) THEN
    ALTER TABLE user_settings ADD COLUMN status_timeout integer DEFAULT 300;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_settings' AND column_name = 'hardware_acceleration'
  ) THEN
    ALTER TABLE user_settings ADD COLUMN hardware_acceleration boolean DEFAULT true;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_settings' AND column_name = 'developer_mode'
  ) THEN
    ALTER TABLE user_settings ADD COLUMN developer_mode boolean DEFAULT false;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_settings' AND column_name = 'debug_logging'
  ) THEN
    ALTER TABLE user_settings ADD COLUMN debug_logging boolean DEFAULT false;
  END IF;
END $$;

-- Add media columns to messages table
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

-- Create avatars bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

-- Create message-media bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('message-media', 'message-media', true)
ON CONFLICT (id) DO NOTHING;

-- RLS policies for avatars bucket
DROP POLICY IF EXISTS "Users can upload their own avatar" ON storage.objects;
CREATE POLICY "Users can upload their own avatar"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'avatars' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users can update their own avatar" ON storage.objects;
CREATE POLICY "Users can update their own avatar"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'avatars' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Anyone can view avatars" ON storage.objects;
CREATE POLICY "Anyone can view avatars"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'avatars');

-- RLS policies for message-media bucket
DROP POLICY IF EXISTS "Users can upload message media" ON storage.objects;
CREATE POLICY "Users can upload message media"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'message-media' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users can view message media" ON storage.objects;
CREATE POLICY "Users can view message media"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'message-media');
