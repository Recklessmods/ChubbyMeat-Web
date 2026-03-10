/*
  # Fix Function Search Path Security Issues

  1. Security Fixes
    - Set immutable search_path for `calculate_distance` function
    - Set immutable search_path for `calculate_call_duration` function
    - This prevents potential security vulnerabilities from search_path manipulation

  2. Changes
    - Recreate both functions with `SET search_path = ''` to make them secure
    - Functions will explicitly reference schema-qualified objects
*/

-- Drop and recreate calculate_distance with secure search_path
DROP FUNCTION IF EXISTS public.calculate_distance(double precision, double precision, double precision, double precision);

CREATE OR REPLACE FUNCTION public.calculate_distance(
  lat1 double precision,
  lon1 double precision,
  lat2 double precision,
  lon2 double precision
)
RETURNS double precision
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $$
DECLARE
  radius double precision := 6371; -- Earth's radius in kilometers
  dlat double precision;
  dlon double precision;
  a double precision;
  c double precision;
BEGIN
  dlat := radians(lat2 - lat1);
  dlon := radians(lon2 - lon1);
  
  a := sin(dlat/2) * sin(dlat/2) + 
       cos(radians(lat1)) * cos(radians(lat2)) * 
       sin(dlon/2) * sin(dlon/2);
  
  c := 2 * atan2(sqrt(a), sqrt(1-a));
  
  RETURN radius * c;
END;
$$;

-- Drop and recreate calculate_call_duration with secure search_path
DROP FUNCTION IF EXISTS public.calculate_call_duration(timestamp with time zone, timestamp with time zone);

CREATE OR REPLACE FUNCTION public.calculate_call_duration(
  start_time timestamp with time zone,
  end_time timestamp with time zone
)
RETURNS integer
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $$
BEGIN
  IF end_time IS NULL THEN
    RETURN 0;
  END IF;
  
  RETURN EXTRACT(EPOCH FROM (end_time - start_time))::integer;
END;
$$;