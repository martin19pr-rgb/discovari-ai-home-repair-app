-- Discovari AI Database Schema
-- Run this in Supabase SQL Editor

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Users table (synced from Clerk webhook)
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  clerk_user_id TEXT UNIQUE NOT NULL,
  email TEXT,
  role TEXT CHECK (role IN ('homeowner', 'contractor')) NOT NULL,
  name TEXT,
  phone TEXT,
  address TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Contractor profiles
CREATE TABLE IF NOT EXISTS contractor_profiles (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  plumbing_role TEXT NOT NULL DEFAULT 'general',
  latitude FLOAT8,
  longitude FLOAT8,
  status TEXT DEFAULT 'available' CHECK (status IN ('available', 'offline', 'on_site')),
  appointment_slots JSONB[] DEFAULT '{}',
  rating DECIMAL(3,2) DEFAULT 0.00 CHECK (rating >= 0 AND rating <= 5),
  total_jobs INTEGER DEFAULT 0,
  completed_jobs INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Damage reports
CREATE TABLE IF NOT EXISTS reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  image_url TEXT,
  description TEXT,
  ai_analysis JSONB,
  price_calc JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Bookings
CREATE TABLE IF NOT EXISTS bookings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  homeowner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  contractor_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  report_id UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  appointment_time TIMESTAMPTZ,
  status TEXT DEFAULT 'requested' CHECK (status IN ('requested', 'accepted', 'in_progress', 'completed', 'cancelled')),
  insurance_selected BOOLEAN DEFAULT FALSE,
  payment_status TEXT DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded')),
  homeowner_notes TEXT,
  contractor_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Payments
CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  stripe_intent_id TEXT UNIQUE,
  amount_cents INTEGER NOT NULL,
  currency TEXT DEFAULT 'ZAR',
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'succeeded', 'failed', 'cancelled')),
  payment_method TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_users_clerk_id ON users(clerk_user_id);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_contractor_profiles_status ON contractor_profiles(status);
CREATE INDEX IF NOT EXISTS idx_contractor_profiles_location ON contractor_profiles(latitude, longitude) WHERE latitude IS NOT NULL AND longitude IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_reports_user_id ON reports(user_id);
CREATE INDEX IF NOT EXISTS idx_bookings_homeowner_id ON bookings(homeowner_id);
CREATE INDEX IF NOT EXISTS idx_bookings_contractor_id ON bookings(contractor_id);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
CREATE INDEX IF NOT EXISTS idx_bookings_appointment_time ON bookings(appointment_time);
CREATE INDEX IF NOT EXISTS idx_payments_booking_id ON payments(booking_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);

-- Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE contractor_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- Users table policies
CREATE POLICY "Users can view own profile" ON users
  FOR SELECT USING (auth.uid()::text = clerk_user_id);

CREATE POLICY "Users can update own profile" ON users
  FOR UPDATE USING (auth.uid()::text = clerk_user_id);

CREATE POLICY "Service role can manage all users" ON users
  FOR ALL USING (auth.role() = 'service_role');

-- Contractor profiles policies
CREATE POLICY "Contractors can view own profile" ON contractor_profiles
  FOR SELECT USING (auth.uid()::text = (SELECT clerk_user_id FROM users WHERE id = user_id));

CREATE POLICY "Contractors can update own profile" ON contractor_profiles
  FOR UPDATE USING (auth.uid()::text = (SELECT clerk_user_id FROM users WHERE id = user_id));

CREATE POLICY "Everyone can view contractor profiles" ON contractor_profiles
  FOR SELECT USING (status = 'available');

CREATE POLICY "Service role can manage all contractor profiles" ON contractor_profiles
  FOR ALL USING (auth.role() = 'service_role');

-- Reports policies
CREATE POLICY "Users can view own reports" ON reports
  FOR SELECT USING (auth.uid()::text = (SELECT clerk_user_id FROM users WHERE id = user_id));

CREATE POLICY "Users can create own reports" ON reports
  FOR INSERT WITH CHECK (auth.uid()::text = (SELECT clerk_user_id FROM users WHERE id = user_id));

CREATE POLICY "Service role can manage all reports" ON reports
  FOR ALL USING (auth.role() = 'service_role');

-- Bookings policies
CREATE POLICY "Homeowners can view own bookings" ON bookings
  FOR SELECT USING (auth.uid()::text = (SELECT clerk_user_id FROM users WHERE id = homeowner_id));

CREATE POLICY "Contractors can view own bookings" ON bookings
  FOR SELECT USING (auth.uid()::text = (SELECT clerk_user_id FROM users WHERE id = contractor_id));

CREATE POLICY "Homeowners can create bookings" ON bookings
  FOR INSERT WITH CHECK (auth.uid()::text = (SELECT clerk_user_id FROM users WHERE id = homeowner_id));

CREATE POLICY "Contractors can update booking status" ON bookings
  FOR UPDATE USING (auth.uid()::text = (SELECT clerk_user_id FROM users WHERE id = contractor_id));

CREATE POLICY "Homeowners can update own bookings" ON bookings
  FOR UPDATE USING (auth.uid()::text = (SELECT clerk_user_id FROM users WHERE id = homeowner_id));

CREATE POLICY "Service role can manage all bookings" ON bookings
  FOR ALL USING (auth.role() = 'service_role');

-- Payments policies
CREATE POLICY "Users can view own payments" ON payments
  FOR SELECT USING (
    auth.uid()::text IN (
      SELECT clerk_user_id FROM users WHERE id = (SELECT homeowner_id FROM bookings WHERE id = booking_id)
    )
  );

CREATE POLICY "Service role can manage all payments" ON payments
  FOR ALL USING (auth.role() = 'service_role');

-- Functions for automatic timestamp updates
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_contractor_profiles_updated_at BEFORE UPDATE ON contractor_profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_reports_updated_at BEFORE UPDATE ON reports
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_bookings_updated_at BEFORE UPDATE ON bookings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_payments_updated_at BEFORE UPDATE ON payments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to update contractor job stats
CREATE OR REPLACE FUNCTION update_contractor_stats()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.status != 'completed' AND NEW.status = 'completed' THEN
    -- Increment completed jobs
    UPDATE contractor_profiles 
    SET 
      completed_jobs = completed_jobs + 1,
      total_jobs = total_jobs + 1
    WHERE user_id = NEW.contractor_id;
  ELSIF TG_OP = 'INSERT' THEN
    -- Increment total jobs
    UPDATE contractor_profiles 
    SET total_jobs = total_jobs + 1
    WHERE user_id = NEW.contractor_id;
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Create trigger for contractor stats
CREATE TRIGGER update_contractor_job_stats
  AFTER INSERT OR UPDATE ON bookings
  FOR EACH ROW EXECUTE FUNCTION update_contractor_stats();

-- Enable Realtime on required tables
ALTER PUBLICATION supabase_realtime ADD TABLE contractor_profiles;
ALTER PUBLICATION supabase_realtime ADD TABLE bookings;

-- Storage bucket for damage images
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'damage-images',
  'damage-images',
  true,
  10485760, -- 10MB
  ARRAY['image/jpeg', 'image/png', 'image/webp']
) ON CONFLICT (id) DO NOTHING;

-- Storage policies for damage-images
CREATE POLICY "Users can upload own damage images" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'damage-images' AND
    auth.uid()::text = (SELECT clerk_user_id FROM users WHERE id = SPLIT_PART(name, '/', 1)::UUID)
  );

CREATE POLICY "Users can view own damage images" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'damage-images' AND
    auth.uid()::text = (SELECT clerk_user_id FROM users WHERE id = SPLIT_PART(name, '/', 1)::UUID)
  );

CREATE POLICY "Public can access damage images via URL" ON storage.objects
  FOR SELECT USING (bucket_id = 'damage-images');

-- Sample data (optional - for testing)
-- This would be removed in production
/*
-- Sample contractor
INSERT INTO users (clerk_user_id, email, role, name, phone) VALUES
('sample_contractor_1', 'contractor@example.com', 'contractor', 'John Plumber', '+27123456789');

INSERT INTO contractor_profiles (user_id, plumbing_role, latitude, longitude, status) VALUES
((SELECT id FROM users WHERE clerk_user_id = 'sample_contractor_1'), 'general', -23.0415, 29.8464, 'available');

-- Sample homeowner
INSERT INTO users (clerk_user_id, email, role, name, phone) VALUES
('sample_homeowner_1', 'homeowner@example.com', 'homeowner', 'Jane Homeowner', '+27123456780');
*/
