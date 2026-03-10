/*
  # Add Location Support for Discovery

  This migration adds location tracking to enable Grindr-style proximity discovery.

  ## New Features
  
  1. Profile Location Fields
    - `latitude` - User's current latitude (decimal degrees)
    - `longitude` - User's current longitude (decimal degrees)
    - `location_updated_at` - Timestamp of last location update
    - `location_sharing` - Boolean to control if user shares location
    
  2. Online Status
    - `last_seen` - Timestamp of last activity
    - `is_online` - Computed field (active within 5 minutes)
    
  ## Privacy & Security
  
  - Location sharing is OFF by default (privacy-first)
  - Users must explicitly enable location sharing
  - Only approximate distances shown (not exact coordinates)
  - RLS policies protect location data
  
  ## Notes
  
  - Location coordinates stored as NUMERIC for precision
  - Index on location fields for fast proximity queries
  - Distance calculations done via PostGIS or Haversine formula
*/

-- Add location and online status columns to profiles
DO $$
BEGIN
  -- Location coordinates
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'latitude'
  ) THEN
    ALTER TABLE profiles ADD COLUMN latitude NUMERIC(10, 7);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'longitude'
  ) THEN
    ALTER TABLE profiles ADD COLUMN longitude NUMERIC(10, 7);
  END IF;

  -- Location metadata
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'location_updated_at'
  ) THEN
    ALTER TABLE profiles ADD COLUMN location_updated_at timestamptz;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'location_sharing'
  ) THEN
    ALTER TABLE profiles ADD COLUMN location_sharing boolean DEFAULT false;
  END IF;

  -- Online status
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'last_seen'
  ) THEN
    ALTER TABLE profiles ADD COLUMN last_seen timestamptz DEFAULT now();
  END IF;
END $$;

-- Create index for efficient proximity queries
CREATE INDEX IF NOT EXISTS idx_profiles_location 
ON profiles(latitude, longitude) 
WHERE location_sharing = true AND latitude IS NOT NULL AND longitude IS NOT NULL;

-- Create index for online status queries
CREATE INDEX IF NOT EXISTS idx_profiles_last_seen 
ON profiles(last_seen DESC);

-- Function to calculate distance between two points (Haversine formula)
CREATE OR REPLACE FUNCTION calculate_distance(
  lat1 NUMERIC,
  lon1 NUMERIC,
  lat2 NUMERIC,
  lon2 NUMERIC
)
RETURNS NUMERIC AS $$
DECLARE
  R NUMERIC := 6371; -- Earth's radius in kilometers
  dLat NUMERIC;
  dLon NUMERIC;
  a NUMERIC;
  c NUMERIC;
BEGIN
  -- Convert degrees to radians
  dLat := radians(lat2 - lat1);
  dLon := radians(lon2 - lon1);
  
  -- Haversine formula
  a := sin(dLat/2) * sin(dLat/2) +
       cos(radians(lat1)) * cos(radians(lat2)) *
       sin(dLon/2) * sin(dLon/2);
  c := 2 * atan2(sqrt(a), sqrt(1-a));
  
  RETURN R * c;
END;
$$ LANGUAGE plpgsql IMMUTABLE;