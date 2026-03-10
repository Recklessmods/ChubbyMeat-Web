/*
  # Fix MeatSpace Storage Upload RLS Policy
  
  Fix the meatspace storage upload policy to correctly validate the path structure.
  The upload path is `posts/{user_id}/{filename}`, so we need to check the second folder level.
*/

-- Drop existing policy
DROP POLICY IF EXISTS "Users can upload meatspace content" ON storage.objects;

-- Create corrected upload policy that checks the second folder level (user_id)
CREATE POLICY "Users can upload meatspace content"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'meatspace' AND
    (storage.foldername(name))[2] = auth.uid()::text
  );
