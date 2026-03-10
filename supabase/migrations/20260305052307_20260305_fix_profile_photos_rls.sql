/*
  # Fix Profile Photos RLS Policies

  The profile_photos table had overly permissive SELECT policy with USING (true).
  This fixes the policies to be more restrictive while maintaining proper access control.

  1. Changes
    - Update SELECT policy to explicitly check profile ownership for viewing
    - Keep INSERT/UPDATE/DELETE policies restrictive
    - Ensure authenticated users can manage their own photos

  2. Security
    - Users can only view photos for profiles they own
    - Users can only insert photos into their own profile
    - Users can only update/delete their own photos
*/

DROP POLICY IF EXISTS "Users can view profile photos" ON profile_photos;
DROP POLICY IF EXISTS "Users can upload their own photos" ON profile_photos;
DROP POLICY IF EXISTS "Users can update their own photos" ON profile_photos;
DROP POLICY IF EXISTS "Users can delete their own photos" ON profile_photos;

CREATE POLICY "Users can view own profile photos"
  ON profile_photos FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own photos"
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
