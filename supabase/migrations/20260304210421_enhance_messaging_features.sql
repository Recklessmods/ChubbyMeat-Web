/*
  # Enhance Messaging with Modern Features
  
  1. Changes to messages table:
    - Add read_by (array of user IDs who read the message)
    - Add reactions (JSON object with emoji counts)
    
  2. New typing_indicators table:
    - Track who is typing in each chat
    
  3. Features:
    - Read receipts tracking
    - Emoji reactions on messages
    - Real-time typing indicators
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'messages' AND column_name = 'read_by'
  ) THEN
    ALTER TABLE messages ADD COLUMN read_by uuid[] DEFAULT ARRAY[]::uuid[];
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'messages' AND column_name = 'reactions'
  ) THEN
    ALTER TABLE messages ADD COLUMN reactions jsonb DEFAULT '{}'::jsonb;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS typing_indicators (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id text NOT NULL,
  sender_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  typing_at timestamptz DEFAULT now(),
  UNIQUE(chat_id, sender_id)
);

ALTER TABLE typing_indicators ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view typing indicators in their chats"
  ON typing_indicators FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can insert their own typing status"
  ON typing_indicators FOR INSERT
  TO authenticated
  WITH CHECK (sender_id = auth.uid());

CREATE POLICY "Users can delete their own typing status"
  ON typing_indicators FOR DELETE
  TO authenticated
  USING (sender_id = auth.uid());
