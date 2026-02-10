-- Warranty and Insurance Features Schema
-- Compatible with SQL Server (MSSQL)

-- Reference table for warranty types
CREATE TABLE warranty_type_values (
  id INT PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  created_at DATETIME DEFAULT GETDATE()
);

INSERT INTO warranty_type_values (id, name) VALUES 
(1, 'basic'),
(2, 'premium'),
(3, 'extended');

-- Reference table for insurance coverage types
CREATE TABLE insurance_coverage_values (
  id INT PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  created_at DATETIME DEFAULT GETDATE()
);

INSERT INTO insurance_coverage_values (id, name) VALUES 
(1, 'none'),
(2, 'appliances'),
(3, 'plumbing'),
(4, 'electrical'),
(5, 'hvac'),
(6, 'roofing'),
(7, 'foundation'),
(8, 'comprehensive');

-- Warranty plans table
CREATE TABLE IF NOT EXISTS warranty_plans (
  id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
  plan_name VARCHAR(255) NOT NULL,
  warranty_type_id INT NOT NULL REFERENCES warranty_type_values(id),
  duration_days INT NOT NULL,
  coverage_scope VARCHAR(MAX) NOT NULL,
  price_cents INT NOT NULL,
  description VARCHAR(MAX),
  included_services VARCHAR(MAX),
  exclusions VARCHAR(MAX),
  is_active BIT DEFAULT 1,
  created_at DATETIME DEFAULT GETDATE(),
  updated_at DATETIME DEFAULT GETDATE()
);

-- Insurance plans table
CREATE TABLE IF NOT EXISTS insurance_plans (
  id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
  plan_name VARCHAR(255) NOT NULL,
  insurance_coverage_id INT NOT NULL REFERENCES insurance_coverage_values(id),
  coverage_items VARCHAR(MAX),
  max_claim_amount INT NOT NULL,
  deductible_cents INT DEFAULT 0,
  monthly_premium_cents INT NOT NULL,
  coverage_areas VARCHAR(MAX) DEFAULT 'kitchen,bathroom,laundry,plumbing',
  description VARCHAR(MAX),
  terms_conditions VARCHAR(MAX),
  is_active BIT DEFAULT 1,
  created_at DATETIME DEFAULT GETDATE(),
  updated_at DATETIME DEFAULT GETDATE()
);

-- Warranty purchases (per booking)
CREATE TABLE IF NOT EXISTS warranty_purchases (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE UNIQUE,
  warranty_plan_id UUID NOT NULL REFERENCES warranty_plans(id),
  customer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'expired', 'claimed', 'redeemed')),
  claim_count INTEGER DEFAULT 0 CHECK (claim_count >= 0),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insurance policies (per user)
CREATE TABLE IF NOT EXISTS insurance_policies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  insurance_plan_id UUID NOT NULL REFERENCES insurance_plans(id),
  policy_number TEXT UNIQUE,
  start_date DATE NOT NULL,
  renewal_date DATE NOT NULL,
  premium_amount INTEGER NOT NULL,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'cancelled', 'expired')),
  coverage_items TEXT[],
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insurance claims table
CREATE TABLE IF NOT EXISTS insurance_claims (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  policy_id UUID NOT NULL REFERENCES insurance_policies(id) ON DELETE CASCADE,
  booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
  claim_type TEXT NOT NULL,
  claim_amount INTEGER NOT NULL,
  status TEXT DEFAULT 'submitted' CHECK (status IN ('submitted', 'under_review', 'approved', 'denied', 'paid')),
  description TEXT,
  supporting_docs TEXT[],
  submitted_at TIMESTAMPTZ DEFAULT NOW(),
  approved_at TIMESTAMPTZ,
  approval_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Warranty claims table
CREATE TABLE IF NOT EXISTS warranty_claims (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  warranty_id UUID NOT NULL REFERENCES warranty_purchases(id) ON DELETE CASCADE,
  booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
  claim_type TEXT NOT NULL,
  issue_description TEXT NOT NULL,
  status TEXT DEFAULT 'submitted' CHECK (status IN ('submitted', 'under_review', 'approved', 'resolved', 'denied')),
  resolution TEXT,
  contractor_id UUID REFERENCES users(id) ON DELETE SET NULL,
  submitted_at TIMESTAMPTZ DEFAULT NOW(),
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Service history (for predictive maintenance and warranty tracking)
CREATE TABLE IF NOT EXISTS service_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  contractor_id UUID NOT NULL REFERENCES users(id) ON DELETE SET NULL,
  booking_id UUID REFERENCES bookings(id) ON DELETE CASCADE,
  service_type TEXT NOT NULL,
  service_date TIMESTAMPTZ NOT NULL,
  service_description TEXT,
  parts_replaced TEXT[],
  cost_cents INTEGER,
  quality_rating INTEGER CHECK (quality_rating >= 1 AND quality_rating <= 5),
  contractor_notes TEXT,
  customer_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Damage triage and severity classification (for AI diagnosis)
CREATE TABLE IF NOT EXISTS damage_assessments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  report_id UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  damage_type TEXT NOT NULL,
  severity TEXT CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  ai_confidence DECIMAL(3,2) CHECK (ai_confidence >= 0 AND ai_confidence <= 1),
  estimated_repair_cost_min INTEGER,
  estimated_repair_cost_max INTEGER,
  immediate_actions TEXT[],
  recommended_contractors TEXT[],
  risk_level TEXT CHECK (risk_level IN ('safe', 'caution', 'urgent', 'emergency')),
  ai_analysis_data JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Contractor matching scores (AI-driven)
CREATE TABLE IF NOT EXISTS contractor_match_scores (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  assessment_id UUID NOT NULL REFERENCES damage_assessments(id) ON DELETE CASCADE,
  contractor_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  match_score DECIMAL(3,2) CHECK (match_score >= 0 AND match_score <= 1),
  location_score DECIMAL(3,2),
  expertise_score DECIMAL(3,2),
  availability_score DECIMAL(3,2),
  rating_score DECIMAL(3,2),
  historical_match_score DECIMAL(3,2),
  ranking INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Predictive maintenance predictions
CREATE TABLE IF NOT EXISTS maintenance_predictions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  prediction_category TEXT NOT NULL,
  confidence_score DECIMAL(3,2),
  predicted_timeline TEXT,
  recommended_action TEXT,
  estimated_cost INTEGER,
  urgency_level TEXT CHECK (urgency_level IN ('low', 'medium', 'high', 'critical')),
  basis_analysis TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_warranty_purchases_booking_id ON warranty_purchases(booking_id);
CREATE INDEX IF NOT EXISTS idx_warranty_purchases_customer_id ON warranty_purchases(customer_id);
CREATE INDEX IF NOT EXISTS idx_insurance_policies_user_id ON insurance_policies(user_id);
CREATE INDEX IF NOT EXISTS idx_insurance_claims_policy_id ON insurance_claims(policy_id);
CREATE INDEX IF NOT EXISTS idx_warranty_claims_warranty_id ON warranty_claims(warranty_id);
CREATE INDEX IF NOT EXISTS idx_service_history_customer_id ON service_history(customer_id);
CREATE INDEX IF NOT EXISTS idx_service_history_contractor_id ON service_history(contractor_id);
CREATE INDEX IF NOT EXISTS idx_damage_assessments_report_id ON damage_assessments(report_id);
CREATE INDEX IF NOT EXISTS idx_damage_assessments_severity ON damage_assessments(severity);
CREATE INDEX IF NOT EXISTS idx_contractor_match_scores_assessment_id ON contractor_match_scores(assessment_id);
CREATE INDEX IF NOT EXISTS idx_contractor_match_scores_contractor_id ON contractor_match_scores(contractor_id);
CREATE INDEX IF NOT EXISTS idx_maintenance_predictions_customer_id ON maintenance_predictions(customer_id);
CREATE INDEX IF NOT EXISTS idx_maintenance_predictions_urgency ON maintenance_predictions(urgency_level);

-- Insert default warranty plans
INSERT INTO warranty_plans (plan_name, plan_type, duration_days, coverage_scope, price_cents, description, included_services)
VALUES
  ('Basic 30-Day', 'basic', 30, 'Parts and labor for initial service', 0, 'Standard 30-day parts warranty', ARRAY['parts', 'labor']),
  ('Premium 90-Day', 'premium', 90, 'Extended parts and labor coverage', 4999, '90-day coverage with priority support', ARRAY['parts', 'labor', 'priority_support']),
  ('Extended 1-Year', 'extended', 365, 'Full coverage with emergency support', 9999, 'Complete 1-year protection with 24/7 emergency line', ARRAY['parts', 'labor', 'priority_support', 'emergency_support', 'free_annual_inspection']);

-- Insert default insurance plans (property appliances, rooms, kitchen, bathrooms, showers, taps)
INSERT INTO insurance_plans (plan_name, coverage_type, coverage_items, max_claim_amount, deductible_cents, monthly_premium_cents, coverage_areas, description)
VALUES
  ('Appliance Plus', 'appliances', ARRAY['refrigerator', 'washer', 'dryer', 'dishwasher', 'oven', 'microwave', 'geyser'], 500000, 5000, 2999, ARRAY['kitchen', 'laundry'], 'Coverage for major home appliances'),
  ('Plumbing Guard', 'plumbing', ARRAY['pipes', 'fixtures', 'water_heater', 'sump_pump', 'taps', 'showers', 'toilets', 'drains'], 750000, 5000, 3999, ARRAY['bathroom', 'kitchen', 'laundry'], 'Comprehensive plumbing: taps, showers, bathrooms'),
  ('Rooms & Property', 'comprehensive', ARRAY['rooms', 'kitchen', 'bathrooms', 'showers', 'taps', 'fixtures', 'walls', 'floors'], 1000000, 5000, 4999, ARRAY['kitchen', 'bathroom', 'all_rooms'], 'Property coverage: rooms, kitchen, bathrooms, showers, taps'),
  ('Electrical Safe', 'electrical', ARRAY['wiring', 'panel', 'outlet', 'breaker'], 500000, 7500, 2499, ARRAY['all'], 'Electrical system protection'),
  ('Comprehensive Home', 'comprehensive', ARRAY['plumbing', 'electrical', 'hvac', 'appliances', 'roof', 'kitchen', 'bathrooms', 'showers', 'taps', 'rooms'], 2000000, 10000, 7999, ARRAY['kitchen', 'bathroom', 'laundry', 'all'], 'Complete home protection: appliances, rooms, kitchen, bathrooms, showers, taps');
