/*
  # Add proper status type support
  
  1. Updates
    - Change activity_status to support: online, away, idle, offline
    - Extends existing status tracking
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT constraint_name FROM information_schema.table_constraints 
    WHERE table_name = 'profiles' AND constraint_name LIKE '%activity_status%check%'
  ) THEN
    ALTER TABLE profiles
    DROP CONSTRAINT IF EXISTS profiles_activity_status_check;
    
    ALTER TABLE profiles
    ADD CONSTRAINT profiles_activity_status_check
    CHECK (activity_status = ANY(ARRAY['online'::text, 'away'::text, 'idle'::text, 'offline'::text]));
  END IF;
END $$;