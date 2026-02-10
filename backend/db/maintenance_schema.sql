-- Discovari AI - Predictive Maintenance Alerts
-- Add tables for tracking maintenance history and generating predictions

-- 1. Maintenance History Table - Track all repairs and maintenance
CREATE TABLE IF NOT EXISTS maintenance_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  damage_report_id UUID REFERENCES reports(id) ON DELETE SET NULL,
  category VARCHAR(50) NOT NULL,
  issue_description TEXT,
  repair_date TIMESTAMPTZ NOT NULL,
  repair_cost DECIMAL(10,2),
  contractor_id UUID REFERENCES contractor_profiles(user_id),
  contractor_notes TEXT,
  images TEXT[] DEFAULT '{}',
  resolution_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_maintenance_user ON maintenance_history(user_id);
CREATE INDEX IF NOT EXISTS idx_maintenance_category ON maintenance_history(category);
CREATE INDEX IF NOT EXISTS idx_maintenance_date ON maintenance_history(repair_date DESC);

-- 2. Predictive Alerts Table - Store AI-generated maintenance predictions
CREATE TABLE IF NOT EXISTS predictive_alerts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  alert_type VARCHAR(50) NOT NULL CHECK (alert_type IN ('preventive', 'seasonal', 'history_based', 'pattern_detected')),
  category VARCHAR(50) NOT NULL,
  risk_description TEXT NOT NULL,
  risk_level VARCHAR(20) NOT NULL CHECK (risk_level IN ('low', 'medium', 'high', 'critical')),
  predicted_timeframe TEXT NOT NULL COMMENT 'e.g., "within 3 months"',
  recommended_actions TEXT[] DEFAULT '{}',
  confidence_score FLOAT CHECK (confidence_score >= 0 AND confidence_score <= 1),
  historical_data JSONB COMMENT 'Data used for prediction',
  is_read BOOLEAN DEFAULT FALSE,
  is_dismissed BOOLEAN DEFAULT FALSE,
  notification_method VARCHAR(50) DEFAULT 'in_app' CHECK (notification_method IN ('in_app', 'email', 'voice', 'all')),
  sent_at TIMESTAMPTZ,
  dismissed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_predictive_user_status ON predictive_alerts(user_id, is_read, is_dismissed);
CREATE INDEX IF NOT EXISTS idx_predictive_risk_level ON predictive_alerts(risk_level);
CREATE INDEX IF NOT EXISTS idx_predictive_category ON predictive_alerts(category);
CREATE INDEX IF NOT EXISTS idx_predictive_created ON predictive_alerts(created_at DESC);

-- 3. Alert Engagement Table - Track user interactions with alerts
CREATE TABLE IF NOT EXISTS alert_engagement (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  alert_id UUID NOT NULL REFERENCES predictive_alerts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  action VARCHAR(50) NOT NULL CHECK (action IN ('viewed', 'clicked', 'dismissed', 'acted_on')),
  action_details JSONB COMMENT 'e.g., booked contractor',
  engagement_time TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_engagement_alert ON alert_engagement(alert_id);
CREATE INDEX IF NOT EXISTS idx_engagement_user_time ON alert_engagement(user_id, engagement_time DESC);

-- 4. Maintenance Schedule Table - Recommended maintenance schedule
CREATE TABLE IF NOT EXISTS maintenance_schedule (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category VARCHAR(50) NOT NULL,
  recommended_frequency VARCHAR(50) NOT NULL COMMENT 'e.g., "annually", "every-6-months"',
  last_maintenance_date TIMESTAMPTZ,
  next_recommended_date TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_schedule_user_date ON maintenance_schedule(user_id, next_recommended_date);

-- 5. Create view for alerts needing to be sent today
CREATE OR REPLACE VIEW unpushed_alerts AS
SELECT pa.* 
FROM predictive_alerts pa
WHERE 
  pa.sent_at IS NULL 
  AND pa.is_dismissed = FALSE
  AND pa.created_at <= NOW()
  AND (pa.expires_at IS NULL OR pa.expires_at > NOW())
ORDER BY pa.created_at ASC;

-- 6. Trigger to maintain maintenance schedule
CREATE OR REPLACE FUNCTION update_maintenance_since_last_repair()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE maintenance_schedule
  SET last_maintenance_date = NEW.repair_date
  WHERE user_id = NEW.user_id 
    AND category = NEW.category;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_maintenance_schedule ON maintenance_history;
CREATE TRIGGER trigger_update_maintenance_schedule
AFTER INSERT ON maintenance_history
FOR EACH ROW
EXECUTE FUNCTION update_maintenance_since_last_repair();

-- 7. Trigger for realtime alert notifications
CREATE OR REPLACE FUNCTION notify_new_predictive_alert()
RETURNS TRIGGER AS $$
BEGIN
  PERFORM pg_notify(
    'predictive_alerts_' || NEW.user_id::text,
    json_build_object(
      'id', NEW.id,
      'category', NEW.category,
      'alert_type', NEW.alert_type,
      'risk_level', NEW.risk_level,
      'created_at', NEW.created_at
    )::text
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_notify_predictive_alert ON predictive_alerts;
CREATE TRIGGER trigger_notify_predictive_alert
AFTER INSERT ON predictive_alerts
FOR EACH ROW
EXECUTE FUNCTION notify_new_predictive_alert();
