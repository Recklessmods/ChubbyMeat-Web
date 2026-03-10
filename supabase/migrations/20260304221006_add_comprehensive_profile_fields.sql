/*
  # Add Comprehensive Profile Fields

  1. New Profile Columns
    - `job_title` (text) - Current job position
    - `company` (text) - Current employer
    - `years_experience` (integer) - Years in field
    - `income_level` (text) - Income bracket
    - `relationship_goal` (text) - What they're looking for
    - `communication_style` (text) - How they prefer to communicate
    - `living_situation` (text) - House type / living arrangement
    - `living_with` (text array) - Who they live with
    - `website` (text) - Personal website URL
    - `instagram` (text) - Instagram handle
    - `twitter` (text) - Twitter handle
    - `tiktok` (text) - TikTok handle
    - `bio_updated_at` (timestamp) - When bio was last updated
    - `photo_count` (integer) - Number of verified photos
    - `followers_count` (integer) - Follower count (cached)
    - `following_count` (integer) - Following count (cached)

  2. New Tables
    - `profile_photos` - Store multiple profile photos with order and verification
    - `profile_social_links` - Store social media links

  3. Security
    - Enable RLS on all new tables
    - Add policies for user data access
*/

-- Add columns to profiles table
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'job_title') THEN
    ALTER TABLE profiles ADD COLUMN job_title text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'company') THEN
    ALTER TABLE profiles ADD COLUMN company text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'years_experience') THEN
    ALTER TABLE profiles ADD COLUMN years_experience integer;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'income_level') THEN
    ALTER TABLE profiles ADD COLUMN income_level text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'relationship_goal') THEN
    ALTER TABLE profiles ADD COLUMN relationship_goal text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'communication_style') THEN
    ALTER TABLE profiles ADD COLUMN communication_style text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'living_situation') THEN
    ALTER TABLE profiles ADD COLUMN living_situation text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'living_with') THEN
    ALTER TABLE profiles ADD COLUMN living_with text[];
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'website') THEN
    ALTER TABLE profiles ADD COLUMN website text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'instagram') THEN
    ALTER TABLE profiles ADD COLUMN instagram text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'twitter') THEN
    ALTER TABLE profiles ADD COLUMN twitter text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'tiktok') THEN
    ALTER TABLE profiles ADD COLUMN tiktok text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'bio_updated_at') THEN
    ALTER TABLE profiles ADD COLUMN bio_updated_at timestamp with time zone DEFAULT now();
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'photo_count') THEN
    ALTER TABLE profiles ADD COLUMN photo_count integer DEFAULT 0;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'followers_count') THEN
    ALTER TABLE profiles ADD COLUMN followers_count integer DEFAULT 0;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'following_count') THEN
    ALTER TABLE profiles ADD COLUMN following_count integer DEFAULT 0;
  END IF;
END $$;

-- Create profile_photos table
CREATE TABLE IF NOT EXISTS profile_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  photo_url text NOT NULL,
  display_order integer DEFAULT 0,
  is_verified boolean DEFAULT false,
  verified_at timestamp with time zone,
  uploaded_at timestamp with time zone DEFAULT now(),
  UNIQUE(user_id, photo_url)
);

ALTER TABLE profile_photos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view profile photos"
  ON profile_photos FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can upload their own photos"
  ON profile_photos FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own photos"
  ON profile_photos FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own photos"
  ON profile_photos FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create profile_social_links table
CREATE TABLE IF NOT EXISTS profile_social_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  platform text NOT NULL,
  handle text NOT NULL,
  url text,
  updated_at timestamp with time zone DEFAULT now(),
  UNIQUE(user_id, platform)
);

ALTER TABLE profile_social_links ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view social links"
  ON profile_social_links FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can manage their own social links"
  ON profile_social_links FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own social links"
  ON profile_social_links FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own social links"
  ON profile_social_links FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_profile_photos_user_id ON profile_photos(user_id);
CREATE INDEX IF NOT EXISTS idx_profile_social_links_user_id ON profile_social_links(user_id);
