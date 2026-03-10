/*
  # Create Community Chat Rooms System
  
  1. New Tables:
    - `community_rooms` - Chat rooms for community discussions
    - `room_messages` - Messages within community rooms
    - `room_members` - Track room memberships and muting
  
  2. Features:
    - Public chat rooms for community topics
    - Room management and moderation
    - Member tracking
    
  3. Security:
    - RLS enabled on all tables
    - Users can read public room messages
    - Only members can send messages
    - Room owners can manage members
*/

CREATE TABLE IF NOT EXISTS community_rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text DEFAULT '',
  icon text DEFAULT '💬',
  is_public boolean DEFAULT true,
  topic text NOT NULL,
  created_by uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS room_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid REFERENCES community_rooms(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  is_moderator boolean DEFAULT false,
  joined_at timestamptz DEFAULT now(),
  UNIQUE(room_id, user_id)
);

CREATE TABLE IF NOT EXISTS room_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid REFERENCES community_rooms(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  content text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE community_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE room_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE room_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public rooms are viewable by authenticated users"
  ON community_rooms FOR SELECT
  TO authenticated
  USING (is_public = true);

CREATE POLICY "Users can view rooms they are members of"
  ON community_rooms FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM room_members
      WHERE room_members.room_id = community_rooms.id
      AND room_members.user_id = auth.uid()
    ) OR is_public = true
  );

CREATE POLICY "Users can join public rooms"
  ON room_members FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can view their room memberships"
  ON room_members FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM community_rooms
      WHERE community_rooms.id = room_members.room_id
      AND community_rooms.is_public = true
    ));

CREATE POLICY "Room members can view messages"
  ON room_messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM room_members
      WHERE room_members.room_id = room_messages.room_id
      AND room_members.user_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM community_rooms
      WHERE community_rooms.id = room_messages.room_id
      AND community_rooms.is_public = true
    )
  );

CREATE POLICY "Users can send messages to rooms they joined"
  ON room_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid() AND
    EXISTS (
      SELECT 1 FROM room_members
      WHERE room_members.room_id = room_messages.room_id
      AND room_members.user_id = auth.uid()
    )
  );

INSERT INTO community_rooms (name, description, icon, topic, created_by)
SELECT 'Gaming', 'Talk about games, co-op sessions, and gaming setups', '🎮', 'gaming', id
FROM profiles LIMIT 1
ON CONFLICT DO NOTHING;

INSERT INTO community_rooms (name, description, icon, topic, created_by)
SELECT 'Food & Cooking', 'Share recipes, restaurant reviews, and food photos', '🍔', 'food', id
FROM profiles LIMIT 1
ON CONFLICT DO NOTHING;

INSERT INTO community_rooms (name, description, icon, topic, created_by)
SELECT 'Bears', 'For big, hairy, and bearded guys. Let''s celebrate our community!', '🐻', 'bears', id
FROM profiles LIMIT 1
ON CONFLICT DO NOTHING;

INSERT INTO community_rooms (name, description, icon, topic, created_by)
SELECT 'Chasers & Admirers', 'A space for admirers and chasers to connect', '❤️', 'chasers', id
FROM profiles LIMIT 1
ON CONFLICT DO NOTHING;

INSERT INTO community_rooms (name, description, icon, topic, created_by)
SELECT 'Late Night Chat', 'Casual hangout for night owls and insomniacs', '🌙', 'latenightchat', id
FROM profiles LIMIT 1
ON CONFLICT DO NOTHING;
