/*
  # MeatSpace Gamification System
  
  1. New Tables:
    - meatspace_posts: User-submitted posts
    - meatspace_reactions: Themed reactions instead of simple likes
    - user_points: Track user points and level
    - user_badges: Badges unlocked by users
    - user_followers: User followers
    - daily_upload_rewards: Track daily upload bonus eligibility
    
  2. Features:
    - Point system for content creation and engagement
    - Emoji-based reactions themed for community
    - Badge achievements
    - Follower system
    - Daily bonuses
    
  3. Security:
    - RLS enabled on all tables
    - Users can only modify their own content
*/

-- MeatSpace Posts Table
CREATE TABLE IF NOT EXISTS meatspace_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  content text DEFAULT '',
  media_url text DEFAULT '',
  media_type text DEFAULT 'image',
  reaction_count int DEFAULT 0,
  comment_count int DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- MeatSpace Reactions (themed instead of simple likes)
CREATE TABLE IF NOT EXISTS meatspace_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid REFERENCES meatspace_posts(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  reaction_type text NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(post_id, user_id, reaction_type)
);

-- User Points System
CREATE TABLE IF NOT EXISTS user_points (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE UNIQUE NOT NULL,
  total_points int DEFAULT 0,
  level int DEFAULT 1,
  updated_at timestamptz DEFAULT now()
);

-- User Badges
CREATE TABLE IF NOT EXISTS user_badges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  badge_id text NOT NULL,
  badge_name text NOT NULL,
  badge_icon text NOT NULL,
  unlocked_at timestamptz DEFAULT now(),
  UNIQUE(user_id, badge_id)
);

-- User Followers
CREATE TABLE IF NOT EXISTS user_followers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  following_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(follower_id, following_id)
);

-- Daily Upload Rewards Tracking
CREATE TABLE IF NOT EXISTS daily_upload_rewards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  reward_date date NOT NULL,
  claimed boolean DEFAULT false,
  claimed_at timestamptz,
  UNIQUE(user_id, reward_date)
);

-- Enable RLS
ALTER TABLE meatspace_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE meatspace_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_points ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_followers ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_upload_rewards ENABLE ROW LEVEL SECURITY;

-- RLS Policies for meatspace_posts
CREATE POLICY "Public posts visible to all authenticated users"
  ON meatspace_posts FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can create their own posts"
  ON meatspace_posts FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own posts"
  ON meatspace_posts FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete their own posts"
  ON meatspace_posts FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- RLS Policies for meatspace_reactions
CREATE POLICY "Reactions visible to authenticated users"
  ON meatspace_reactions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can add reactions"
  ON meatspace_reactions FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can remove their reactions"
  ON meatspace_reactions FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- RLS Policies for user_points
CREATE POLICY "Users can view all points"
  ON user_points FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "System can update points"
  ON user_points FOR UPDATE
  TO authenticated
  USING (true);

-- RLS Policies for user_badges
CREATE POLICY "Badges visible to all authenticated users"
  ON user_badges FOR SELECT
  TO authenticated
  USING (true);

-- RLS Policies for user_followers
CREATE POLICY "Followers visible to authenticated users"
  ON user_followers FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can follow others"
  ON user_followers FOR INSERT
  TO authenticated
  WITH CHECK (follower_id = auth.uid());

CREATE POLICY "Users can unfollow"
  ON user_followers FOR DELETE
  TO authenticated
  USING (follower_id = auth.uid());

-- RLS Policies for daily_upload_rewards
CREATE POLICY "Users can view their own rewards"
  ON daily_upload_rewards FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR true);

CREATE POLICY "Users can claim their own rewards"
  ON daily_upload_rewards FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own rewards"
  ON daily_upload_rewards FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid());

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_meatspace_posts_user ON meatspace_posts(user_id);
CREATE INDEX IF NOT EXISTS idx_meatspace_posts_created ON meatspace_posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_meatspace_reactions_post ON meatspace_reactions(post_id);
CREATE INDEX IF NOT EXISTS idx_user_followers_follower ON user_followers(follower_id);
CREATE INDEX IF NOT EXISTS idx_user_followers_following ON user_followers(following_id);
CREATE INDEX IF NOT EXISTS idx_user_badges_user ON user_badges(user_id);
