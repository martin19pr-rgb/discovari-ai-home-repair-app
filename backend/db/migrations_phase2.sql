-- Workflow Phase 2: Database Extensions for Realtime Tracking and Payments
-- Run these migrations in Supabase SQL Editor

-- 1. Add current_location tracking to contractor_profiles
ALTER TABLE contractor_profiles
ADD COLUMN IF NOT EXISTS current_location JSONB DEFAULT NULL;
-- Format: {lat: float, lng: float, timestamp: timestamptz}

-- 2. Add tracking fields to bookings
ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS quote_amount NUMERIC(10,2) DEFAULT NULL,
ADD COLUMN IF NOT EXISTS appointment_slot TIMESTAMPTZ DEFAULT NULL,
ADD COLUMN IF NOT EXISTS tracking_channel TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS quote_data JSONB DEFAULT NULL;

-- 3. Extend payments table with user references
ALTER TABLE payments
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES users(id) ON DELETE CASCADE,
ADD COLUMN IF NOT EXISTS contractor_id UUID REFERENCES users(id) ON DELETE CASCADE;

-- 4. Update RLS policies for payments with user tracking
DROP POLICY IF EXISTS "Users can view own payments" ON payments;

CREATE POLICY "Users can view own payments as homeowner" ON payments
  FOR SELECT USING (
    auth.uid()::text = (SELECT clerk_user_id FROM users WHERE id = user_id)
  );

CREATE POLICY "Contractors can view own payments" ON payments
  FOR SELECT USING (
    auth.uid()::text = (SELECT clerk_user_id FROM users WHERE id = contractor_id)
  );

-- 5. Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_contractor_current_location ON contractor_profiles USING GIN (current_location);
CREATE INDEX IF NOT EXISTS idx_bookings_quote_amount ON bookings(quote_amount) WHERE quote_amount IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_payments_user_id ON payments(user_id);
CREATE INDEX IF NOT EXISTS idx_payments_contractor_id ON payments(contractor_id);

-- 6. Enable Realtime on payments and contractor locations
ALTER PUBLICATION supabase_realtime ADD TABLE IF NOT EXISTS payments;

-- 7. Add function to calculate distance between points (Haversine)
CREATE OR REPLACE FUNCTION haversine_distance(
  lat1 FLOAT8,
  lon1 FLOAT8,
  lat2 FLOAT8,
  lon2 FLOAT8
) RETURNS FLOAT8 AS $$
DECLARE
  R CONSTANT FLOAT8 := 6371; -- Earth radius in km
  dlat FLOAT8;
  dlon FLOAT8;
  a FLOAT8;
  c FLOAT8;
BEGIN
  dlat := RADIANS(lat2 - lat1);
  dlon := RADIANS(lon2 - lon1);
  a := SIN(dlat / 2) * SIN(dlat / 2) +
       COS(RADIANS(lat1)) * COS(RADIANS(lat2)) * SIN(dlon / 2) * SIN(dlon / 2);
  c := 2 * ATAN2(SQRT(a), SQRT(1 - a));
  RETURN R * c;
END;
$$ LANGUAGE plpgsql;

-- 8. Add helper function to get nearby contractors
CREATE OR REPLACE FUNCTION get_nearby_contractors(
  user_lat FLOAT8,
  user_lng FLOAT8,
  radius_km FLOAT8 DEFAULT 50
) RETURNS TABLE(
  contractor_id UUID,
  name TEXT,
  email TEXT,
  phone TEXT,
  rating DECIMAL,
  total_jobs INTEGER,
  status TEXT,
  distance_km FLOAT8
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    cp.user_id,
    u.name,
    u.email,
    u.phone,
    cp.rating,
    cp.total_jobs,
    cp.status,
    haversine_distance(user_lat, user_lng, cp.latitude, cp.longitude)
  FROM contractor_profiles cp
  JOIN users u ON cp.user_id = u.id
  WHERE 
    cp.status IN ('available', 'on_site') AND
    haversine_distance(user_lat, user_lng, cp.latitude, cp.longitude) <= radius_km
  ORDER BY distance_km ASC;
END;
$$ LANGUAGE plpgsql;

-- 9. Add function for payment history with role filter
CREATE OR REPLACE FUNCTION get_payment_history(
  role_type TEXT,
  limit_count INT DEFAULT 50,
  offset_count INT DEFAULT 0
) RETURNS TABLE(
  id UUID,
  booking_id UUID,
  amount_cents INTEGER,
  currency TEXT,
  status TEXT,
  payment_method TEXT,
  created_at TIMESTAMPTZ,
  contractor_name TEXT,
  homeowner_name TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.id,
    p.booking_id,
    p.amount_cents,
    p.currency,
    p.status,
    p.payment_method,
    p.created_at,
    (SELECT u.name FROM users u WHERE u.id = p.contractor_id),
    (SELECT u.name FROM users u WHERE u.id = p.user_id)
  FROM payments p
  WHERE 
    CASE 
      WHEN role_type = 'homeowner' THEN p.user_id = auth.uid()::UUID
      WHEN role_type = 'contractor' THEN p.contractor_id = auth.uid()::UUID
      ELSE FALSE
    END
  ORDER BY p.created_at DESC
  LIMIT limit_count
  OFFSET offset_count;
END;
$$ LANGUAGE plpgsql;

-- 10. Create trigger for location timestamp
CREATE OR REPLACE FUNCTION update_location_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.current_location IS NOT NULL THEN
    NEW.current_location = jsonb_set(
      NEW.current_location,
      '{timestamp}',
      to_jsonb(NOW())
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_contractor_location_timestamp
BEFORE INSERT OR UPDATE ON contractor_profiles
FOR EACH ROW
EXECUTE FUNCTION update_location_timestamp();

-- 11. Add comment for documentation
COMMENT ON COLUMN contractor_profiles.current_location IS 'JSON object with lat, lng, timestamp for realtime location tracking';
COMMENT ON COLUMN bookings.quote_amount IS 'Quote amount in cents (ZAR)';
COMMENT ON COLUMN bookings.appointment_slot IS 'Scheduled appointment time';
COMMENT ON COLUMN bookings.tracking_channel IS 'Supabase realtime channel name for tracking updates';
