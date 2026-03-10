/*
  # Fix avatar_url default value

  1. Changes
    - Change avatar_url default from empty string to NULL
    - This prevents the column from being set to empty string by default
    - Allows proper distinction between "no avatar set" (NULL) and "avatar URL set" (string)
*/

DO $$
BEGIN
  ALTER TABLE profiles ALTER COLUMN avatar_url SET DEFAULT NULL;
EXCEPTION WHEN OTHERS THEN
  -- Column default may have already been changed
  NULL;
END $$;
