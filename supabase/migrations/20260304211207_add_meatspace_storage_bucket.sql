/*
  # Add MeatSpace Storage Bucket
  
  1. Storage Buckets
    - `meatspace` - Photos and videos for MeatSpace posts
  
  2. Storage Policies
    - Users can upload their own meatspace content
    - Anyone can view meatspace content (public)
    - Users can delete their own content
*/

-- Create meatspace storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('meatspace', 'meatspace', true)
ON CONFLICT (id) DO NOTHING;

-- Users can upload meatspace content
CREATE POLICY "Users can upload meatspace content"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'meatspace' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- Anyone can view meatspace content
CREATE POLICY "Anyone can view meatspace content"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'meatspace');

-- Users can delete their own meatspace content
CREATE POLICY "Users can delete own meatspace content"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'meatspace' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );
