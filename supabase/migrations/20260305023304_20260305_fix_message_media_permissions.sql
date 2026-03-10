/*
  # Fix message media storage permissions

  1. Changes
    - Remove overly permissive "Users can view message media" policy
    - Keep the restrictive policy that only shows media in own conversations
    - Ensures users can only see media they're involved in

  2. Security
    - Users can only view message media from their own conversations
    - Prevents unauthorized access to other users' shared media
*/

DROP POLICY IF EXISTS "Users can view message media" ON storage.objects;
