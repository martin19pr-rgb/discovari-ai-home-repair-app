-- Contractor Certificate & Verification System
-- Run in Supabase SQL Editor

-- Add certificate/document verification fields to contractor_profiles
ALTER TABLE contractor_profiles ADD COLUMN IF NOT EXISTS certificate_url VARCHAR(500);
ALTER TABLE contractor_profiles ADD COLUMN IF NOT EXISTS certificate_file_type VARCHAR(50);
ALTER TABLE contractor_profiles ADD COLUMN IF NOT EXISTS certificate_file_name VARCHAR(255);
ALTER TABLE contractor_profiles ADD COLUMN IF NOT EXISTS resume_url VARCHAR(500);
ALTER TABLE contractor_profiles ADD COLUMN IF NOT EXISTS resume_file_name VARCHAR(255);
ALTER TABLE contractor_profiles ADD COLUMN IF NOT EXISTS referrals TEXT;
ALTER TABLE contractor_profiles ADD COLUMN IF NOT EXISTS verification_status VARCHAR(50) DEFAULT 'pending' CHECK (verification_status IN ('pending', 'reviewing', 'approved', 'rejected'));
ALTER TABLE contractor_profiles ADD COLUMN IF NOT EXISTS document_submission_date TIMESTAMPTZ;
ALTER TABLE contractor_profiles ADD COLUMN IF NOT EXISTS verification_complete_date TIMESTAMPTZ;
ALTER TABLE contractor_profiles ADD COLUMN IF NOT EXISTS verification_notes TEXT;
ALTER TABLE contractor_profiles ADD COLUMN IF NOT EXISTS go_live_date TIMESTAMPTZ;

-- Add certificate verification algorithm fields
ALTER TABLE contractor_profiles ADD COLUMN IF NOT EXISTS certificate_verification_score INTEGER CHECK (certificate_verification_score >= 0 AND certificate_verification_score <= 100);
ALTER TABLE contractor_profiles ADD COLUMN IF NOT EXISTS certificate_verification_algorithm_data JSONB;
ALTER TABLE contractor_profiles ADD COLUMN IF NOT EXISTS certificate_verified_at TIMESTAMPTZ;
ALTER TABLE contractor_profiles ADD COLUMN IF NOT EXISTS auto_verified BOOLEAN DEFAULT FALSE;

-- Create certificate_verifications table for audit trail
CREATE TABLE IF NOT EXISTS certificate_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contractor_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  document_type VARCHAR(50) CHECK (document_type IN ('certificate', 'resume', 'referral')),
  file_url TEXT,
  file_name TEXT,
  file_type VARCHAR(50),
  submission_date TIMESTAMPTZ DEFAULT NOW(),
  verification_status VARCHAR(50) DEFAULT 'pending' CHECK (verification_status IN ('pending', 'reviewing', 'approved', 'rejected')),
  verified_by UUID REFERENCES users(id) ON DELETE SET NULL,
  verified_date TIMESTAMPTZ,
  verification_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_contractor_profiles_verification_status ON contractor_profiles(verification_status);
CREATE INDEX IF NOT EXISTS idx_contractor_profiles_go_live_date ON contractor_profiles(go_live_date);
CREATE INDEX IF NOT EXISTS idx_contractor_profiles_certificate_verification_score ON contractor_profiles(certificate_verification_score);
CREATE INDEX IF NOT EXISTS idx_contractor_profiles_auto_verified ON contractor_profiles(auto_verified);
CREATE INDEX IF NOT EXISTS idx_certificate_verifications_contractor_id ON certificate_verifications(contractor_id);
CREATE INDEX IF NOT EXISTS idx_certificate_verifications_status ON certificate_verifications(verification_status);
CREATE INDEX IF NOT EXISTS idx_certificate_verifications_document_type ON certificate_verifications(document_type);

-- Add trigger to auto-check if contractor is ready to go live
CREATE OR REPLACE FUNCTION check_contractor_ready_for_golive()
RETURNS TRIGGER AS $$
BEGIN
  -- Update go_live_date when verification is approved and profile is complete
  IF NEW.verification_status = 'approved' AND 
     NEW.years_of_experience IS NOT NULL AND
     NEW.bank_name IS NOT NULL THEN
    NEW.go_live_date = NOW() + INTERVAL '12 hours';
    NEW.certificate_verified_at = NOW();
  END IF;
  
  -- Auto-approve if certificate score is 90+ (high confidence)
  IF NEW.certificate_verification_score >= 90 AND NEW.auto_verified = FALSE THEN
    NEW.verification_status = 'approved';
    NEW.auto_verified = TRUE;
    NEW.go_live_date = NOW() + INTERVAL '12 hours';
    NEW.certificate_verified_at = NOW();
    NEW.verification_notes = 'Auto-approved: High-confidence certificate verification (' || NEW.certificate_verification_score || '/100)';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop trigger if exists and recreate
DROP TRIGGER IF EXISTS contractor_golive_trigger ON contractor_profiles;

CREATE TRIGGER contractor_golive_trigger
BEFORE UPDATE ON contractor_profiles
FOR EACH ROW
EXECUTE FUNCTION check_contractor_ready_for_golive();

