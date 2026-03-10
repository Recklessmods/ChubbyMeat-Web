/*
  # Remove Dating Features

  This migration removes all dating-related functionality from the database.

  ## Changes
  
  1. Dropped Tables
    - `likes` - User likes/swipes (dating feature)
    - `matches` - Mutual likes/matches (dating feature)
  
  2. Profile Schema Updates
    - Remove `looking_for` array (dating preference)
    - Remove `interests` array (dating preference)
    - Remove `location` field (dating feature)
    
  ## Rationale
  
  The platform is transitioning from a dating app to a pure social networking
  and adult content platform. Users can still connect through:
  - Friend requests
  - Direct messaging
  - Public MEATSPACE feed
  - Video/voice calls

  ## Notes
  
  - All existing data in these tables will be permanently deleted
  - Friend connections remain unaffected
  - Messages and conversations remain intact
*/

-- Drop likes table and related policies
DROP TABLE IF EXISTS likes CASCADE;

-- Drop matches table and related policies
DROP TABLE IF EXISTS matches CASCADE;

-- Remove dating-related columns from profiles
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'looking_for'
  ) THEN
    ALTER TABLE profiles DROP COLUMN looking_for;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'interests'
  ) THEN
    ALTER TABLE profiles DROP COLUMN interests;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'location'
  ) THEN
    ALTER TABLE profiles DROP COLUMN location;
  END IF;
END $$;