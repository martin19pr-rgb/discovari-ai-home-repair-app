-- ============================================
-- Voice Assistant & AI Diagnosis Enhancements
-- SQL Server Version
-- Created: February 2026
-- ============================================

-- 1. Voice Commands Table - Track parsed voice workflow commands
IF OBJECT_ID(N'dbo.voice_commands', N'U') IS NULL
BEGIN
  CREATE TABLE voice_commands (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    user_id UNIQUEIDENTIFIER NOT NULL,
    transcribed_text NVARCHAR(MAX) NOT NULL,
    parsed_intent VARCHAR(50) NOT NULL CHECK (parsed_intent IN ('scan', 'report', 'match', 'book', 'check_status', 'explain')),
    parameters NVARCHAR(MAX) DEFAULT '{}',
    workflow_actions NVARCHAR(MAX) DEFAULT '[]',
    executed_actions NVARCHAR(MAX) DEFAULT '[]',
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'executing', 'completed', 'failed')),
    error_message NVARCHAR(MAX),
    created_at DATETIMEOFFSET DEFAULT SYSDATETIMEOFFSET(),
    updated_at DATETIMEOFFSET DEFAULT SYSDATETIMEOFFSET(),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX idx_voice_commands_user_id ON voice_commands(user_id);
  CREATE INDEX idx_voice_commands_status ON voice_commands(status);
  CREATE INDEX idx_voice_commands_created_at ON voice_commands(created_at DESC);
END;

-- 2. Emergency Alerts Table - Store emergency detections with contractor notifications
IF OBJECT_ID(N'dbo.emergency_alerts', N'U') IS NULL
BEGIN
  CREATE TABLE emergency_alerts (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    diagnosis_id UNIQUEIDENTIFIER NOT NULL,
    damage_report_id UNIQUEIDENTIFIER NOT NULL,
    user_id UNIQUEIDENTIFIER NOT NULL,
    severity_level VARCHAR(20) NOT NULL CHECK (severity_level IN ('Low', 'Medium', 'High', 'Emergency')),
    immediate_action NVARCHAR(MAX) NOT NULL,
    is_emergency BIT DEFAULT 0,
    risk_factors NVARCHAR(MAX) DEFAULT '[]',
    alerted_contractors NVARCHAR(MAX) DEFAULT '[]',
    contractor_responses NVARCHAR(MAX) DEFAULT '{}',
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'acknowledged', 'resolved', 'false_alarm')),
    created_at DATETIMEOFFSET DEFAULT SYSDATETIMEOFFSET(),
    resolved_at DATETIMEOFFSET,
    updated_at DATETIMEOFFSET DEFAULT SYSDATETIMEOFFSET(),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX idx_emergency_alerts_user_id ON emergency_alerts(user_id);
  CREATE INDEX idx_emergency_alerts_diagnosis_id ON emergency_alerts(diagnosis_id);
  CREATE INDEX idx_emergency_alerts_is_emergency ON emergency_alerts(is_emergency);
  CREATE INDEX idx_emergency_alerts_status ON emergency_alerts(status);
  CREATE INDEX idx_emergency_alerts_created_at ON emergency_alerts(created_at DESC);
END;

-- 3. AI Reasoning Logs Table - Store detailed AI reasoning chains
IF OBJECT_ID(N'dbo.ai_reasoning_logs', N'U') IS NULL
BEGIN
  CREATE TABLE ai_reasoning_logs (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    diagnosis_id UNIQUEIDENTIFIER NOT NULL,
    reasoning_chain NVARCHAR(MAX) NOT NULL,
    confidence_score FLOAT NOT NULL CHECK (confidence_score >= 0 AND confidence_score <= 1),
    model_used VARCHAR(50) DEFAULT 'gpt-4-turbo',
    tokens_used NVARCHAR(MAX) DEFAULT '{"prompt": 0, "completion": 0}',
    reasoning_time_ms INT,
    created_at DATETIMEOFFSET DEFAULT SYSDATETIMEOFFSET(),
    FOREIGN KEY (diagnosis_id) REFERENCES diagnoses(id) ON DELETE CASCADE
  );

  CREATE INDEX idx_ai_reasoning_diagnosis_id ON ai_reasoning_logs(diagnosis_id);
  CREATE INDEX idx_ai_reasoning_confidence ON ai_reasoning_logs(confidence_score DESC);
END;

-- 4. Enhanced Diagnoses Table - Add new fields for AI reasoning
-- Note: These columns should exist in your diagnoses table.
-- If not, uncomment and run the following ALTER TABLE statements:

/*
IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='diagnoses' AND COLUMN_NAME='ai_reasoning_id')
  ALTER TABLE diagnoses ADD ai_reasoning_id UNIQUEIDENTIFIER;

IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='diagnoses' AND COLUMN_NAME='confidence_score')
  ALTER TABLE diagnoses ADD confidence_score FLOAT DEFAULT 0.85;

IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='diagnoses' AND COLUMN_NAME='immediate_action')
  ALTER TABLE diagnoses ADD immediate_action NVARCHAR(MAX);

IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='diagnoses' AND COLUMN_NAME='is_emergency')
  ALTER TABLE diagnoses ADD is_emergency BIT DEFAULT 0;

IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='diagnoses' AND COLUMN_NAME='reasoning_chain')
  ALTER TABLE diagnoses ADD reasoning_chain NVARCHAR(MAX);
*/

-- 5. Contractor Alert Subscriptions - Allow contractors to get realtime alerts
IF OBJECT_ID(N'dbo.contractor_alert_subscriptions', N'U') IS NULL
BEGIN
  CREATE TABLE contractor_alert_subscriptions (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    contractor_id UNIQUEIDENTIFIER NOT NULL,
    alert_type VARCHAR(50) NOT NULL CHECK (alert_type IN ('emergency', 'high_priority', 'all')),
    location_radius_km INT DEFAULT 50,
    location_lat FLOAT,
    location_lng FLOAT,
    damage_categories NVARCHAR(MAX) DEFAULT '[]',
    is_active BIT DEFAULT 1,
    created_at DATETIMEOFFSET DEFAULT SYSDATETIMEOFFSET(),
    updated_at DATETIMEOFFSET DEFAULT SYSDATETIMEOFFSET(),
    FOREIGN KEY (contractor_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX idx_contractor_alerts_contractor_id ON contractor_alert_subscriptions(contractor_id);
  CREATE INDEX idx_contractor_alerts_is_active ON contractor_alert_subscriptions(is_active);
  CREATE INDEX idx_contractor_alerts_location ON contractor_alert_subscriptions(location_lat, location_lng);
END;

-- 6. Alert Notifications Log - Track which contractors received alerts
IF OBJECT_ID(N'dbo.alert_notifications', N'U') IS NULL
BEGIN
  CREATE TABLE alert_notifications (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    alert_id UNIQUEIDENTIFIER NOT NULL,
    contractor_id UNIQUEIDENTIFIER NOT NULL,
    sent_at DATETIMEOFFSET DEFAULT SYSDATETIMEOFFSET(),
    read_at DATETIMEOFFSET,
    response_status VARCHAR(20) DEFAULT 'pending' CHECK (response_status IN ('pending', 'accepted', 'rejected', 'expired')),
    response_at DATETIMEOFFSET,
    created_at DATETIMEOFFSET DEFAULT SYSDATETIMEOFFSET(),
    FOREIGN KEY (alert_id) REFERENCES emergency_alerts(id) ON DELETE CASCADE,
    FOREIGN KEY (contractor_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX idx_alert_notifications_alert_id ON alert_notifications(alert_id);
  CREATE INDEX idx_alert_notifications_contractor_id ON alert_notifications(contractor_id);
  CREATE INDEX idx_alert_notifications_response_status ON alert_notifications(response_status);
END;

-- 7. Security Notes
-- SQL Server does not support RLS policies like PostgreSQL
-- Instead, implement row-level security in your application logic by:
-- 1. Always filter queries by user_id or contractor_id
-- 2. Validate user_id matches current authenticated user
-- 3. Check role-based permissions before allowing operations

-- 8. Migration Complete
-- All 5 tables created successfully for Voice AI Enhancements
-- Tables: voice_commands, emergency_alerts, ai_reasoning_logs, contractor_alert_subscriptions, alert_notifications
-- Additional ALTER TABLE statements available in commented section above