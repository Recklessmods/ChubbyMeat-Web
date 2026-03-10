/*
  # Create MEATSPACE Schema

  1. New Tables
    - `meatspace_posts`
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to profiles)
      - `content` (text) - Post caption/description
      - `media_url` (text) - URL to photo or video
      - `media_type` (text) - 'image' or 'video'
      - `likes_count` (integer) - Number of likes
      - `comments_count` (integer) - Number of comments
      - `created_at` (timestamptz)

    - `meatspace_likes`
      - `id` (uuid, primary key)
      - `post_id` (uuid, foreign key to meatspace_posts)
      - `user_id` (uuid, foreign key to profiles)
      - `created_at` (timestamptz)

    - `meatspace_comments`
      - `id` (uuid, primary key)
      - `post_id` (uuid, foreign key to meatspace_posts)
      - `user_id` (uuid, foreign key to profiles)
      - `content` (text)
      - `created_at` (timestamptz)

  2. Storage
    - Create storage bucket for meatspace media

  3. Security
    - Enable RLS on all tables
    - Add policies for authenticated users to read all posts
    - Add policies for users to create/delete their own posts
    - Add policies for users to like/unlike posts
    - Add policies for users to comment on posts
*/

-- Create meatspace_posts table
CREATE TABLE IF NOT EXISTS meatspace_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  content text DEFAULT '',
  media_url text NOT NULL,
  media_type text NOT NULL CHECK (media_type IN ('image', 'video')),
  likes_count integer DEFAULT 0,
  comments_count integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Create meatspace_likes table
CREATE TABLE IF NOT EXISTS meatspace_likes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid REFERENCES meatspace_posts(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(post_id, user_id)
);

-- Create meatspace_comments table
CREATE TABLE IF NOT EXISTS meatspace_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid REFERENCES meatspace_posts(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  content text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE meatspace_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE meatspace_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE meatspace_comments ENABLE ROW LEVEL SECURITY;

-- Policies for meatspace_posts
DROP POLICY IF EXISTS "Anyone can view posts" ON meatspace_posts;
CREATE POLICY "Anyone can view posts"
  ON meatspace_posts FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Users can create posts" ON meatspace_posts;
CREATE POLICY "Users can create posts"
  ON meatspace_posts FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own posts" ON meatspace_posts;
CREATE POLICY "Users can delete own posts"
  ON meatspace_posts FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Policies for meatspace_likes
DROP POLICY IF EXISTS "Users can view all likes" ON meatspace_likes;
CREATE POLICY "Users can view all likes"
  ON meatspace_likes FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Users can like posts" ON meatspace_likes;
CREATE POLICY "Users can like posts"
  ON meatspace_likes FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can unlike posts" ON meatspace_likes;
CREATE POLICY "Users can unlike posts"
  ON meatspace_likes FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Policies for meatspace_comments
DROP POLICY IF EXISTS "Users can view all comments" ON meatspace_comments;
CREATE POLICY "Users can view all comments"
  ON meatspace_comments FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Users can create comments" ON meatspace_comments;
CREATE POLICY "Users can create comments"
  ON meatspace_comments FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own comments" ON meatspace_comments;
CREATE POLICY "Users can delete own comments"
  ON meatspace_comments FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create storage bucket for meatspace media
INSERT INTO storage.buckets (id, name, public)
VALUES ('meatspace-media', 'meatspace-media', true)
ON CONFLICT (id) DO NOTHING;

-- RLS policies for meatspace-media bucket
DROP POLICY IF EXISTS "Users can upload meatspace media" ON storage.objects;
CREATE POLICY "Users can upload meatspace media"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'meatspace-media' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users can view meatspace media" ON storage.objects;
CREATE POLICY "Users can view meatspace media"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'meatspace-media');

DROP POLICY IF EXISTS "Users can delete own meatspace media" ON storage.objects;
CREATE POLICY "Users can delete own meatspace media"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'meatspace-media' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_meatspace_posts_user_id ON meatspace_posts(user_id);
CREATE INDEX IF NOT EXISTS idx_meatspace_posts_created_at ON meatspace_posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_meatspace_likes_post_id ON meatspace_likes(post_id);
CREATE INDEX IF NOT EXISTS idx_meatspace_likes_user_id ON meatspace_likes(user_id);
CREATE INDEX IF NOT EXISTS idx_meatspace_comments_post_id ON meatspace_comments(post_id);

-- Function to update likes count
CREATE OR REPLACE FUNCTION update_post_likes_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE meatspace_posts SET likes_count = likes_count + 1 WHERE id = NEW.post_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE meatspace_posts SET likes_count = likes_count - 1 WHERE id = OLD.post_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Function to update comments count
CREATE OR REPLACE FUNCTION update_post_comments_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE meatspace_posts SET comments_count = comments_count + 1 WHERE id = NEW.post_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE meatspace_posts SET comments_count = comments_count - 1 WHERE id = OLD.post_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Create triggers
DROP TRIGGER IF EXISTS trigger_update_likes_count ON meatspace_likes;
CREATE TRIGGER trigger_update_likes_count
  AFTER INSERT OR DELETE ON meatspace_likes
  FOR EACH ROW EXECUTE FUNCTION update_post_likes_count();

DROP TRIGGER IF EXISTS trigger_update_comments_count ON meatspace_comments;
CREATE TRIGGER trigger_update_comments_count
  AFTER INSERT OR DELETE ON meatspace_comments
  FOR EACH ROW EXECUTE FUNCTION update_post_comments_count();
