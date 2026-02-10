-- Discovari AI Enhancements - Advanced Voice & Diagnosis Features
-- Run this migration to add support for voice workflow automation and emergency alerts

-- 1. Voice Commands Table - Track parsed voice commands and workflow execution
CREATE TABLE IF NOT EXISTS voice_commands (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  transcribed_text TEXT NOT NULL,
  parsed_intent VARCHAR(50) NOT NULL,
  parameters JSONB,
  workflow_actions TEXT[] DEFAULT '{}',
  executed_actions TEXT[] DEFAULT '{}',
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'executing', 'completed', 'failed')),
  error_message TEXT,
  confidence_score FLOAT CHECK (confidence_score >= 0 AND confidence_score <= 1),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_voice_commands_user_date ON voice_commands(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_voice_commands_intent ON voice_commands(parsed_intent);

-- 2. Emergency Alerts Table - Track safety risks and contractor notifications
CREATE TABLE IF NOT EXISTS emergency_alerts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  damage_report_id UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  severity_level VARCHAR(20) NOT NULL CHECK (severity_level IN ('low', 'medium', 'high', 'emergency')),
  immediate_action TEXT NOT NULL,
  risk_factors TEXT[] DEFAULT '{}',
  recommended_actions TEXT[] DEFAULT '{}',
  alerted_contractors UUID[] DEFAULT '{}',
  alert_status VARCHAR(20) DEFAULT 'active' CHECK (alert_status IN ('active', 'acknowledged', 'resolved')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  acknowledged_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_emergency_alerts_user_status ON emergency_alerts(user_id, alert_status);
CREATE INDEX IF NOT EXISTS idx_emergency_alerts_severity ON emergency_alerts(severity_level);
CREATE INDEX IF NOT EXISTS idx_emergency_alerts_created ON emergency_alerts(created_at DESC);

-- 3. AI Reasoning Logs Table - Store reasoning chains for diagnosis decisions
CREATE TABLE IF NOT EXISTS ai_reasoning_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  damage_report_id UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  reasoning_type VARCHAR(50) NOT NULL CHECK (reasoning_type IN ('severity', 'emergency_detection', 'contractor_match', 'cost_estimation')),
  reasoning_process JSONB NOT NULL,
  confidence_score FLOAT CHECK (confidence_score >= 0 AND confidence_score <= 1),
  model_used VARCHAR(100),
  tokens_used INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_reasoning_report ON ai_reasoning_logs(damage_report_id);
CREATE INDEX IF NOT EXISTS idx_ai_reasoning_type ON ai_reasoning_logs(reasoning_type);

-- 4. Update diagnoses table to include new fields for severity assessment
ALTER TABLE diagnoses 
ADD COLUMN IF NOT EXISTS ai_reasoning JSONB,
ADD COLUMN IF NOT EXISTS confidence_score FLOAT DEFAULT 0.85 CHECK (confidence_score >= 0 AND confidence_score <= 1),
ADD COLUMN IF NOT EXISTS immediate_action TEXT,
ADD COLUMN IF NOT EXISTS risk_factors TEXT[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS is_emergency BOOLEAN DEFAULT FALSE;

-- 5. Create realtime trigger for emergency alerts
CREATE OR REPLACE FUNCTION notify_emergency_alert()
RETURNS TRIGGER AS $$
BEGIN
  PERFORM pg_notify(
    'emergency_alerts',
    json_build_object(
      'id', NEW.id,
      'user_id', NEW.user_id,
      'severity_level', NEW.severity_level,
      'immediate_action', NEW.immediate_action,
      'created_at', NEW.created_at
    )::text
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_emergency_alert_notify ON emergency_alerts;
CREATE TRIGGER trigger_emergency_alert_notify
AFTER INSERT ON emergency_alerts
FOR EACH ROW
EXECUTE FUNCTION notify_emergency_alert();

-- 6. Create realtime trigger for contractor alert broadcasts
CREATE OR REPLACE FUNCTION notify_contractors_for_alert()
RETURNS TRIGGER AS $$
BEGIN
  PERFORM pg_notify(
    'contractor_emergency_' || contractor_id::text,
    json_build_object(
      'alert_id', NEW.id,
      'severity_level', NEW.severity_level,
      'immediate_action', NEW.immediate_action,
      'damage_report_id', NEW.damage_report_id
    )::text
  )
  FROM UNNEST(NEW.alerted_contractors) AS contractor_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_contractor_emergency_notify ON emergency_alerts;
CREATE TRIGGER trigger_contractor_emergency_notify
AFTER UPDATE OF alert_status ON emergency_alerts
FOR EACH ROW
WHEN (NEW.alert_status = 'active')
EXECUTE FUNCTION notify_contractors_for_alert();
