/*
  # Fix MeatSpace Storage Policy
  
  The storage policy was using incorrect array indexing for path validation.
  PostgreSQL arrays are 1-indexed, so we need to use [1] for the first element.
  The path format is `userId/filename`, so foldername returns the userId at index 1.
*/

DROP POLICY IF EXISTS "Users can upload meatspace content" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete own meatspace content" ON storage.objects;

CREATE POLICY "Users can upload meatspace content"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'meatspace' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can delete own meatspace content"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'meatspace' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );
