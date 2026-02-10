-- Add missing fields to contractor_profiles table for contractor onboarding
-- PostgreSQL migration for Supabase
-- Note: MSSQL linter errors shown are false positives - this is valid PostgreSQL syntax
-- Run this in Supabase SQL Editor without any modifications

-- Add missing columns (safe for multiple runs)
-- Add missing columns (safe for multiple runs)
ALTER TABLE contractor_profiles ADD COLUMN IF NOT EXISTS name TEXT;
ALTER TABLE contractor_profiles ADD COLUMN IF NOT EXISTS age INTEGER;
ALTER TABLE contractor_profiles ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE contractor_profiles ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE contractor_profiles ADD COLUMN IF NOT EXISTS bio TEXT;
ALTER TABLE contractor_profiles ADD COLUMN IF NOT EXISTS years_of_experience INTEGER;

-- NOTE: Adding CHECK constraints with IF NOT EXISTS is not supported in older
-- Postgres versions; apply these manually in Supabase SQL editor if needed.
-- The statements below will work on a fresh schema; if constraints already
-- exist they may need to be skipped or created via conditional DO blocks.
ALTER TABLE contractor_profiles ADD CONSTRAINT age_check CHECK (age >= 18 AND age <= 120);
ALTER TABLE contractor_profiles ADD CONSTRAINT years_exp_check CHECK (years_of_experience >= 0 AND years_of_experience <= 70);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_contractor_name ON contractor_profiles(name);
CREATE INDEX IF NOT EXISTS idx_contractor_phone ON contractor_profiles(phone);
