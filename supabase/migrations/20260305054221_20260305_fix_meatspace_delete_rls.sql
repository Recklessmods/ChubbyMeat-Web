/*
  # Fix MeatSpace Storage Delete RLS Policy
  
  Fix the meatspace storage delete policy to correctly validate the path structure.
  The upload path is `posts/{user_id}/{filename}`, so we need to check the second folder level.
*/

-- Drop existing delete policy
DROP POLICY IF EXISTS "Users can delete own meatspace content" ON storage.objects;

-- Create corrected delete policy that checks the second folder level (user_id)
CREATE POLICY "Users can delete own meatspace content"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'meatspace' AND
    (storage.foldername(name))[2] = auth.uid()::text
  );
