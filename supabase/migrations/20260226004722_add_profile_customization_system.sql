/*
  # Add Profile Customization System

  1. New Tables
    - `profile_items` - Available items in the shop
      - `id` (uuid, primary key)
      - `name` (text) - Item name
      - `description` (text) - Item description
      - `type` (text) - background, badge, border, effect, theme, sticker, frame
      - `rarity` (text) - common, rare, epic, legendary
      - `price` (int) - Cost in coins
      - `preview_url` (text) - Preview image/video
      - `data` (jsonb) - Item configuration (colors, animations, etc.)
      - `is_active` (boolean) - Available for purchase
      - `created_at` (timestamptz)
    
    - `user_inventory` - Items owned by users
      - `id` (uuid, primary key)
      - `user_id` (uuid, references profiles)
      - `item_id` (uuid, references profile_items)
      - `purchased_at` (timestamptz)
      - `is_equipped` (boolean)
    
    - `user_wallet` - Virtual currency
      - `user_id` (uuid, primary key, references profiles)
      - `coins` (int) - Free currency
      - `premium_coins` (int) - Premium currency
      - `lifetime_earned` (int)
      - `updated_at` (timestamptz)
    
    - `profile_customization` - Active profile customizations
      - `user_id` (uuid, primary key, references profiles)
      - `background_item_id` (uuid, references profile_items)
      - `border_item_id` (uuid, references profile_items)
      - `badge_slots` (jsonb) - Array of equipped badge IDs
      - `effect_item_id` (uuid, references profile_items)
      - `theme_item_id` (uuid, references profile_items)
      - `stickers` (jsonb) - Array of stickers with positions
      - `frame_item_id` (uuid, references profile_items)
      - `background_color` (text)
      - `text_color` (text)
      - `accent_color` (text)
      - `updated_at` (timestamptz)
    
    - `currency_transactions` - Track coin transactions
      - `id` (uuid, primary key)
      - `user_id` (uuid, references profiles)
      - `amount` (int)
      - `type` (text) - earn, spend, gift, purchase
      - `description` (text)
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on all new tables
    - Users can view all items
    - Users can only manage their own inventory and customizations
    - Prevent negative coin balances

  3. Notes
    - Items can be layered for rich customization
    - Badge slots limited to 6 per profile
    - Stickers can be positioned freely
    - Currency earned through activity and achievements
*/

-- Create profile_items table
CREATE TABLE IF NOT EXISTS profile_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text NOT NULL,
  type text NOT NULL CHECK (type IN ('background', 'badge', 'border', 'effect', 'theme', 'sticker', 'frame', 'animation')),
  rarity text NOT NULL CHECK (rarity IN ('common', 'rare', 'epic', 'legendary')) DEFAULT 'common',
  price int NOT NULL DEFAULT 0,
  preview_url text,
  data jsonb DEFAULT '{}'::jsonb,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

-- Create user_wallet table
CREATE TABLE IF NOT EXISTS user_wallet (
  user_id uuid PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  coins int DEFAULT 1000,
  premium_coins int DEFAULT 0,
  lifetime_earned int DEFAULT 1000,
  updated_at timestamptz DEFAULT now()
);

-- Create user_inventory table
CREATE TABLE IF NOT EXISTS user_inventory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  item_id uuid NOT NULL REFERENCES profile_items(id) ON DELETE CASCADE,
  purchased_at timestamptz DEFAULT now(),
  is_equipped boolean DEFAULT false,
  UNIQUE(user_id, item_id)
);

-- Create profile_customization table
CREATE TABLE IF NOT EXISTS profile_customization (
  user_id uuid PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  background_item_id uuid REFERENCES profile_items(id),
  border_item_id uuid REFERENCES profile_items(id),
  badge_slots jsonb DEFAULT '[]'::jsonb,
  effect_item_id uuid REFERENCES profile_items(id),
  theme_item_id uuid REFERENCES profile_items(id),
  stickers jsonb DEFAULT '[]'::jsonb,
  frame_item_id uuid REFERENCES profile_items(id),
  background_color text DEFAULT '#1e293b',
  text_color text DEFAULT '#ffffff',
  accent_color text DEFAULT '#f43f5e',
  updated_at timestamptz DEFAULT now()
);

-- Create currency_transactions table
CREATE TABLE IF NOT EXISTS currency_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  amount int NOT NULL,
  type text NOT NULL CHECK (type IN ('earn', 'spend', 'gift', 'purchase', 'reward')),
  description text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_profile_items_type ON profile_items(type);
CREATE INDEX IF NOT EXISTS idx_profile_items_rarity ON profile_items(rarity);
CREATE INDEX IF NOT EXISTS idx_profile_items_active ON profile_items(is_active);
CREATE INDEX IF NOT EXISTS idx_user_inventory_user_id ON user_inventory(user_id);
CREATE INDEX IF NOT EXISTS idx_user_inventory_item_id ON user_inventory(item_id);
CREATE INDEX IF NOT EXISTS idx_currency_transactions_user_id ON currency_transactions(user_id);

-- Enable RLS
ALTER TABLE profile_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_wallet ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE profile_customization ENABLE ROW LEVEL SECURITY;
ALTER TABLE currency_transactions ENABLE ROW LEVEL SECURITY;

-- Profile Items Policies (public viewing)
CREATE POLICY "Anyone can view active profile items"
  ON profile_items FOR SELECT
  USING (is_active = true);

-- User Wallet Policies
CREATE POLICY "Users can view own wallet"
  ON user_wallet FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own wallet"
  ON user_wallet FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id AND coins >= 0 AND premium_coins >= 0);

CREATE POLICY "Users can insert own wallet"
  ON user_wallet FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- User Inventory Policies
CREATE POLICY "Users can view all inventories"
  ON user_inventory FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can insert own inventory"
  ON user_inventory FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own inventory"
  ON user_inventory FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own inventory"
  ON user_inventory FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Profile Customization Policies
CREATE POLICY "Users can view all customizations"
  ON profile_customization FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can insert own customization"
  ON profile_customization FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own customization"
  ON profile_customization FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Currency Transactions Policies
CREATE POLICY "Users can view own transactions"
  ON currency_transactions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own transactions"
  ON currency_transactions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Function to initialize wallet for new users
CREATE OR REPLACE FUNCTION initialize_user_wallet()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  INSERT INTO user_wallet (user_id, coins, premium_coins, lifetime_earned)
  VALUES (NEW.id, 1000, 0, 1000)
  ON CONFLICT (user_id) DO NOTHING;
  
  INSERT INTO profile_customization (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;
  
  RETURN NEW;
END;
$$;

-- Trigger to initialize wallet for new profiles
DROP TRIGGER IF EXISTS on_profile_created_init_wallet ON profiles;
CREATE TRIGGER on_profile_created_init_wallet
  AFTER INSERT ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION initialize_user_wallet();

-- Insert starter items
INSERT INTO profile_items (name, description, type, rarity, price, data) VALUES
  ('Ocean Waves', 'Animated ocean background with waves', 'background', 'common', 100, '{"gradient": ["#0ea5e9", "#06b6d4"], "animation": "waves"}'),
  ('Sunset Gradient', 'Beautiful sunset colors', 'background', 'common', 100, '{"gradient": ["#f97316", "#ec4899", "#8b5cf6"]}'),
  ('Starry Night', 'Twinkling stars background', 'background', 'rare', 250, '{"gradient": ["#1e1b4b", "#312e81"], "animation": "stars"}'),
  ('Northern Lights', 'Aurora borealis effect', 'background', 'epic', 500, '{"gradient": ["#10b981", "#3b82f6", "#8b5cf6"], "animation": "aurora"}'),
  ('Galaxy', 'Cosmic galaxy background', 'background', 'legendary', 1000, '{"gradient": ["#1e1b4b", "#7c3aed", "#ec4899"], "animation": "galaxy"}'),
  
  ('Gold Border', 'Shiny gold border', 'border', 'rare', 200, '{"color": "#fbbf24", "width": 4, "style": "solid"}'),
  ('Rainbow Border', 'Animated rainbow border', 'border', 'epic', 400, '{"gradient": ["#ef4444", "#f59e0b", "#10b981", "#3b82f6", "#8b5cf6"], "animation": "pulse"}'),
  ('Neon Glow', 'Glowing neon border', 'border', 'epic', 450, '{"color": "#06b6d4", "glow": true, "animation": "glow"}'),
  ('Diamond Border', 'Crystalline border effect', 'border', 'legendary', 800, '{"gradient": ["#dbeafe", "#e0e7ff"], "animation": "sparkle"}'),
  
  ('Verified', 'Verified user badge', 'badge', 'rare', 300, '{"icon": "check-circle", "color": "#3b82f6"}'),
  ('Early Supporter', 'Founding member badge', 'badge', 'epic', 0, '{"icon": "star", "color": "#fbbf24"}'),
  ('Social Butterfly', 'Connect with 50 friends', 'badge', 'rare', 0, '{"icon": "users", "color": "#ec4899"}'),
  ('Night Owl', 'Active late at night', 'badge', 'common', 150, '{"icon": "moon", "color": "#8b5cf6"}'),
  ('Party Animal', 'Join 100 events', 'badge', 'epic', 0, '{"icon": "party-popper", "color": "#f97316"}'),
  ('Globetrotter', 'Share location often', 'badge', 'rare', 0, '{"icon": "globe", "color": "#10b981"}'),
  
  ('Floating Hearts', 'Hearts float up screen', 'effect', 'rare', 300, '{"type": "floating", "icon": "heart", "color": "#ec4899"}'),
  ('Sparkles', 'Sparkle effect on profile', 'effect', 'common', 150, '{"type": "sparkle", "color": "#fbbf24"}'),
  ('Confetti', 'Celebration confetti', 'effect', 'epic', 500, '{"type": "confetti", "colors": ["#ef4444", "#f59e0b", "#10b981", "#3b82f6"]}'),
  ('Snow', 'Falling snow effect', 'effect', 'rare', 250, '{"type": "falling", "icon": "snowflake", "color": "#dbeafe"}'),
  
  ('Classic Frame', 'Ornate picture frame', 'frame', 'rare', 200, '{"style": "ornate", "color": "#92400e"}'),
  ('Neon Frame', 'Glowing neon frame', 'frame', 'epic', 400, '{"style": "neon", "color": "#06b6d4", "glow": true}'),
  ('Gold Frame', 'Luxurious gold frame', 'frame', 'legendary', 750, '{"style": "luxury", "color": "#fbbf24"}'),
  
  ('Cool Emoji', 'Sunglasses emoji sticker', 'sticker', 'common', 50, '{"emoji": "😎", "size": "medium"}'),
  ('Fire', 'Fire emoji sticker', 'sticker', 'common', 50, '{"emoji": "🔥", "size": "medium"}'),
  ('Star', 'Star emoji sticker', 'sticker', 'common', 50, '{"emoji": "⭐", "size": "medium"}'),
  ('Heart', 'Heart emoji sticker', 'sticker', 'common', 50, '{"emoji": "❤️", "size": "medium"}'),
  ('Crown', 'Crown emoji sticker', 'sticker', 'rare', 100, '{"emoji": "👑", "size": "medium"}')
ON CONFLICT DO NOTHING;