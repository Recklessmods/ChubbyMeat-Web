/*
  # Add Meatspace Comments System

  1. New Tables
    - `meatspace_comments`
      - `id` (uuid, primary key)
      - `post_id` (uuid, foreign key to meatspace_posts)
      - `user_id` (uuid, foreign key to auth.users)
      - `content` (text)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
      - `likes_count` (integer, default 0)

  2. Security
    - Enable RLS on comments table
    - Users can view comments on any post
    - Users can only create/edit/delete their own comments
    - Add indexes for performance

  3. Indexes
    - post_id for quick comment retrieval
    - user_id for user's own comments
*/

CREATE TABLE IF NOT EXISTS meatspace_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES meatspace_posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  likes_count integer DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_meatspace_comments_post_id ON meatspace_comments(post_id);
CREATE INDEX IF NOT EXISTS idx_meatspace_comments_user_id ON meatspace_comments(user_id);

ALTER TABLE meatspace_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view comments on posts"
  ON meatspace_comments FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can insert their own comments"
  ON meatspace_comments FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own comments"
  ON meatspace_comments FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own comments"
  ON meatspace_comments FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);
