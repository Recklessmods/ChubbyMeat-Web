/*
  # Fix message media storage bucket access

  1. Change Storage Configuration
    - Make message-media bucket public so authenticated users can read uploaded media
  
  2. Add Storage Policies
    - Allow authenticated users to upload media
    - Allow authenticated users to read media
    - Allow users to delete only their own media

  3. Purpose
    - Enable proper display of shared media in messages
    - Ensure users can see photos and videos sent in conversations
*/

-- Make the message-media bucket public for read access
UPDATE storage.buckets
SET public = true
WHERE name = 'message-media';

-- Create storage policy for authenticated uploads
DROP POLICY IF EXISTS "Authenticated users can upload media" ON storage.objects;
CREATE POLICY "Authenticated users can upload media"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'message-media'::text);

-- Create storage policy for authenticated reads (public access)
DROP POLICY IF EXISTS "Public read access to message media" ON storage.objects;
CREATE POLICY "Public read access to message media"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'message-media'::text);

-- Create storage policy for user delete
DROP POLICY IF EXISTS "Users can delete own message media" ON storage.objects;
CREATE POLICY "Users can delete own message media"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'message-media'::text AND owner = auth.uid());
