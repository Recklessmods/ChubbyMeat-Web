/*
  # Add Video and Voice Calls Support

  1. New Tables
    - `calls`
      - `id` (uuid, primary key) - Unique call identifier
      - `caller_id` (uuid, foreign key) - User initiating the call
      - `receiver_id` (uuid, foreign key) - User receiving the call
      - `call_type` (text) - Type of call: 'video' or 'voice'
      - `status` (text) - Call status: 'pending', 'active', 'ended', 'rejected', 'missed'
      - `started_at` (timestamptz) - When call was initiated
      - `answered_at` (timestamptz, nullable) - When call was answered
      - `ended_at` (timestamptz, nullable) - When call ended
      - `duration` (integer, nullable) - Call duration in seconds
      - `created_at` (timestamptz) - Record creation timestamp

    - `call_signals`
      - `id` (uuid, primary key) - Unique signal identifier
      - `call_id` (uuid, foreign key) - Associated call
      - `sender_id` (uuid, foreign key) - User sending the signal
      - `signal_type` (text) - Type: 'offer', 'answer', 'ice-candidate'
      - `signal_data` (jsonb) - WebRTC signal data
      - `created_at` (timestamptz) - Signal timestamp

  2. Security
    - Enable RLS on all tables
    - Users can only access calls they are part of
    - Users can only send/receive signals for their own calls
    - Automatic cleanup of old signals after call ends

  3. Indexes
    - Index on call status for active call queries
    - Index on receiver_id for incoming call notifications
    - Index on call_id for signal lookups
*/

-- Create calls table
CREATE TABLE IF NOT EXISTS calls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  caller_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  receiver_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  call_type text NOT NULL CHECK (call_type IN ('video', 'voice')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'ended', 'rejected', 'missed')),
  started_at timestamptz DEFAULT now(),
  answered_at timestamptz,
  ended_at timestamptz,
  duration integer,
  created_at timestamptz DEFAULT now()
);

-- Create call_signals table for WebRTC signaling
CREATE TABLE IF NOT EXISTS call_signals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  call_id uuid REFERENCES calls(id) ON DELETE CASCADE NOT NULL,
  sender_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  signal_type text NOT NULL CHECK (signal_type IN ('offer', 'answer', 'ice-candidate')),
  signal_data jsonb NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_calls_status ON calls(status) WHERE status IN ('pending', 'active');
CREATE INDEX IF NOT EXISTS idx_calls_receiver ON calls(receiver_id, status);
CREATE INDEX IF NOT EXISTS idx_call_signals_call_id ON call_signals(call_id, created_at DESC);

-- Enable RLS
ALTER TABLE calls ENABLE ROW LEVEL SECURITY;
ALTER TABLE call_signals ENABLE ROW LEVEL SECURITY;

-- RLS Policies for calls table
CREATE POLICY "Users can view calls they are part of"
  ON calls FOR SELECT
  TO authenticated
  USING (auth.uid() = caller_id OR auth.uid() = receiver_id);

CREATE POLICY "Users can create calls as caller"
  ON calls FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = caller_id);

CREATE POLICY "Users can update their own calls"
  ON calls FOR UPDATE
  TO authenticated
  USING (auth.uid() = caller_id OR auth.uid() = receiver_id)
  WITH CHECK (auth.uid() = caller_id OR auth.uid() = receiver_id);

CREATE POLICY "Users can delete calls they initiated"
  ON calls FOR DELETE
  TO authenticated
  USING (auth.uid() = caller_id);

-- RLS Policies for call_signals table
CREATE POLICY "Users can view signals for their calls"
  ON call_signals FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM calls
      WHERE calls.id = call_signals.call_id
      AND (calls.caller_id = auth.uid() OR calls.receiver_id = auth.uid())
    )
  );

CREATE POLICY "Users can send signals for their calls"
  ON call_signals FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = sender_id
    AND EXISTS (
      SELECT 1 FROM calls
      WHERE calls.id = call_signals.call_id
      AND (calls.caller_id = auth.uid() OR calls.receiver_id = auth.uid())
    )
  );

CREATE POLICY "Users can delete their own signals"
  ON call_signals FOR DELETE
  TO authenticated
  USING (auth.uid() = sender_id);

-- Function to automatically calculate call duration when ending
CREATE OR REPLACE FUNCTION calculate_call_duration()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'ended' AND OLD.status = 'active' AND NEW.answered_at IS NOT NULL THEN
    NEW.duration := EXTRACT(EPOCH FROM (NEW.ended_at - NEW.answered_at))::integer;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to calculate duration
DROP TRIGGER IF EXISTS trigger_calculate_call_duration ON calls;
CREATE TRIGGER trigger_calculate_call_duration
  BEFORE UPDATE ON calls
  FOR EACH ROW
  EXECUTE FUNCTION calculate_call_duration();

-- Function to clean up old signals after call ends
CREATE OR REPLACE FUNCTION cleanup_call_signals()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'ended' THEN
    DELETE FROM call_signals WHERE call_id = NEW.id AND created_at < NEW.ended_at - INTERVAL '5 minutes';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to cleanup signals
DROP TRIGGER IF EXISTS trigger_cleanup_call_signals ON calls;
CREATE TRIGGER trigger_cleanup_call_signals
  AFTER UPDATE ON calls
  FOR EACH ROW
  EXECUTE FUNCTION cleanup_call_signals();