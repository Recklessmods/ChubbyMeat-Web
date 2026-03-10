/*
  # Add System Theme Support
  
  Update user_settings to support 'system' theme option
  
  ## Changes
  - Updated theme column CHECK constraint to include 'system'
  - Default theme remains 'dark' for backward compatibility
*/

DO $$
BEGIN
  -- Drop the existing constraint
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_name = 'user_settings' AND constraint_name LIKE '%theme%'
  ) THEN
    ALTER TABLE user_settings DROP CONSTRAINT IF EXISTS "user_settings_theme_check";
  END IF;

  -- Add the new constraint with system support
  ALTER TABLE user_settings
  ADD CONSTRAINT user_settings_theme_check 
  CHECK (theme IN ('light', 'dark', 'auto', 'system'));
EXCEPTION WHEN duplicate_object THEN
  NULL;
END $$;
