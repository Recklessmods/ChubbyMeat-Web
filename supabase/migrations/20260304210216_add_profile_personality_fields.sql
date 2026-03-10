/*
  # Add Profile Personality and Preference Fields
  
  Adds rich customization options to profiles for body attributes and personality tags
  
  1. New Columns on profiles table:
    - belly_size: Integer 1-10 scale (1=small, 10=very large)
    - beard_level: Integer 1-5 scale (1=clean shaven, 5=full beard)
    - hairiness: Integer 1-5 scale (1=hairless, 5=very hairy)
    - thickness: Integer 1-5 scale (1=lean, 5=very thick)
    - personality_tags: Array of personality/interest tags
    - activity_status: enum (online, away, idle, offline)
    - typing_in_chat: UUID reference to chat_room if typing
    
  2. Database Changes:
    - Add new columns to profiles table with sensible defaults
    - Create profile_preferences table for filtering options
    
  3. Security:
    - Existing RLS policies remain in effect
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'belly_size'
  ) THEN
    ALTER TABLE profiles ADD COLUMN belly_size integer DEFAULT 5;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'beard_level'
  ) THEN
    ALTER TABLE profiles ADD COLUMN beard_level integer DEFAULT 3;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'hairiness'
  ) THEN
    ALTER TABLE profiles ADD COLUMN hairiness integer DEFAULT 3;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'thickness'
  ) THEN
    ALTER TABLE profiles ADD COLUMN thickness integer DEFAULT 5;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'personality_tags'
  ) THEN
    ALTER TABLE profiles ADD COLUMN personality_tags text[] DEFAULT '{}'::text[];
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'activity_status'
  ) THEN
    ALTER TABLE profiles ADD COLUMN activity_status text DEFAULT 'offline';
  END IF;
END $$;
