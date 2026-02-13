-- Add banking information fields to contractor_profiles table
-- PostgreSQL migration for Supabase
-- Run this in Supabase SQL Editor

-- Add banking columns (safe for multiple runs with IF NOT EXISTS)
ALTER TABLE contractor_profiles ADD COLUMN IF NOT EXISTS bank_name VARCHAR(255);
ALTER TABLE contractor_profiles ADD COLUMN IF NOT EXISTS account_holder VARCHAR(255);
ALTER TABLE contractor_profiles ADD COLUMN IF NOT EXISTS account_number VARCHAR(50);
ALTER TABLE contractor_profiles ADD COLUMN IF NOT EXISTS branch_code VARCHAR(20);

-- Add specializations column as JSONB for flexible array storage
ALTER TABLE contractor_profiles ADD COLUMN IF NOT EXISTS specializations JSONB DEFAULT '[]'::jsonb;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_contractor_bank_name ON contractor_profiles(bank_name);
CREATE INDEX IF NOT EXISTS idx_contractor_account_holder ON contractor_profiles(account_holder);

-- Add updated_at timestamp update for data modification tracking
ALTER TABLE contractor_profiles ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

-- Optional: Create a trigger to auto-update updated_at on row modification
-- (Only if the trigger doesn't already exist)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger 
    WHERE tgname = 'contractor_profiles_updated_at_trigger'
  ) THEN
    CREATE TRIGGER contractor_profiles_updated_at_trigger
    BEFORE UPDATE ON contractor_profiles
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;
