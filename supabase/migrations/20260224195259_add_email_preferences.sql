/*
  # Add Email Notification Preferences

  1. Changes
    - Add email_notifications column to profiles table
    - Stores user preferences for different types of email notifications
    - Default values enable all notifications
  
  2. New Columns
    - email_notifications (jsonb): Stores notification preferences
      - friend_requests: boolean (default: true)
      - messages: boolean (default: true)
      - friend_accepted: boolean (default: true)
      - missed_calls: boolean (default: true)
  
  3. Security
    - Users can only update their own email preferences
*/

-- Add email notification preferences to profiles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'email_notifications'
  ) THEN
    ALTER TABLE profiles ADD COLUMN email_notifications jsonb DEFAULT '{"friend_requests": true, "messages": true, "friend_accepted": true, "missed_calls": true}'::jsonb;
  END IF;
END $$;

-- Update existing profiles to have default email preferences
UPDATE profiles 
SET email_notifications = '{"friend_requests": true, "messages": true, "friend_accepted": true, "missed_calls": true}'::jsonb
WHERE email_notifications IS NULL;
