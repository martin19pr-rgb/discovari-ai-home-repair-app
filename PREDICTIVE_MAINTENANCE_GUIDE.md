# Predictive Maintenance System - Implementation Guide

## Overview

The Predictive Maintenance System analyzes user's home repair history and proactively alerts them of maintenance needs before they become emergencies. It uses AI reasoning to identify patterns and predict future repairs with confidence scoring.

## Key Features

✅ **Historical Analysis**: Analyzes past repairs to identify patterns
✅ **Seasonal Predictions**: Recommends seasonal maintenance (spring roof inspection, fall HVAC prep)
✅ **Pattern Detection**: Identifies escalating issues (small leak → water damage → mold)
✅ **Automated Scheduling**: Daily cron job runs predictive analysis for all users
✅ **Multi-Channel Notifications**: Voice (TTS), Email, and In-app alerts
✅ **User Engagement Tracking**: Monitor which alerts users act on
✅ **Smart Alert Deduplication**: Prevents alert fatigue with frequency checks
✅ **Confidence Scoring**: Shows how certain the prediction is

## Architecture

### Backend Services

#### 1. **predictiveMaintenanceService.ts**

Main service for analyzing history and generating predictions.

```typescript
// Analyze single user's history
analyzeMaintenanceHistory(userId: string) → PredictiveAlert[]

// Generate generic preventive alerts for new users
generatePreventiveAlerts() → PredictiveAlert[]

// Create alert in database
createPredictiveAlert(userId, alert) → alertId

// Get unpushed alerts
getUnpushedAlerts(userId) → alert[]

// Mark as sent
markAlertSent(alertId) → boolean

// Check frequency (prevent duplicates)
shouldAlertUser(userId, category) → boolean

// Detect seasonal needs based on month
detectSeasonalNeeds() → PredictiveAlert[]
```

**Key Algorithm**:

1. Fetch user's maintenance history
2. Group repairs by category
3. Calculate frequency and intervals
4. Send to GPT-4o-mini with system prompt to analyze patterns
5. Parse AI response for predictions
6. Add expiration dates based on timeframe
7. Check frequency to avoid duplicates
8. Return list of alerts with confidence scores

#### 2. **notificationService.ts**

Handles delivery of alerts via multiple channels.

```typescript
// Send via OpenAI TTS
sendVoiceNotification(alertId, text, userId) → boolean

// Send formatted HTML email
sendEmailNotification(alertId, userEmail, alertData) → boolean

// Create in-app notification
createInAppNotification(alertId, userId) → boolean

// Comprehensive notification
sendAlertNotification(alertId, userId, text, alertData) → {voiceSent, emailSent}

// Respects quiet hours and user preferences
```

**Features**:

- Reads user notification preferences (voice, email, in-app)
- Respects quiet hours (no voice between 10 PM - 8 AM by default)
- Beautiful HTML email templates with risk level colors
- Stores audio files in Supabase storage
- Logs all notifications for analytics

#### 3. **cronJobService.ts**

Schedules recurring analysis and notification jobs.

```typescript
// Start all jobs
startAllCronJobs() → {maintenanceJob, notificationJob, expirationJob}

// Daily analysis (8 AM ET)
startPredictiveMaintenanceJob() - runs analyzeMaintenanceHistory for all users

// Hourly delivery (every hour)
startNotificationDeliveryJob() - sends pending notifications

// Daily cleanup (2 AM ET)
startAlertExpirationJob() - marks expired alerts as dismissed

// Manual trigger for testing
triggerManualAnalysis(userId?) → {success, stats}

// Get job status
getCronJobStatus() → status map
```

### Database Schema

Already created in `backend/db/maintenance_schema.sql`:

```sql
-- Track all repairs and maintenance
maintenance_history (
  id, user_id, damage_report_id, category, issue_description,
  repair_date, repair_cost, contractor_id, contractor_notes,
  images[], resolution_notes, created_at, updated_at
)

-- Store AI predictions
predictive_alerts (
  id, user_id, alert_type, category, risk_description,
  risk_level, predicted_timeframe, recommended_actions,
  confidence_score, is_read, is_dismissed,
  notification_method, sent_at, dismissed_at,
  created_at, expires_at
)

-- Track user interactions
alert_engagement (
  id, alert_id, user_id, engagement_type,
  action_data, created_at
)

-- Recommended maintenance frequency
maintenance_schedule (
  id, user_id, category, recommended_frequency_days,
  last_service_date, next_service_date, created_at
)

-- View for notification delivery
unpushed_alerts - shows alerts with sent_at = null
```

### API Endpoints

All routes under `/api/ai/maintenance/`

```typescript
POST   /maintenance/analyze-history
       Body: { userId }
       Response: { alertsGenerated, alerts[] }

GET    /maintenance/alerts/:userId
       Response: { count, alerts[] }

POST   /maintenance/dismiss-alert
       Body: { alertId }
       Response: { success }

POST   /maintenance/mark-alert-read
       Body: { alertId, userId }
       Response: { success }

POST   /maintenance/log-alert-action
       Body: { alertId, userId, actionType, actionData? }
       Response: { success }

GET    /maintenance/schedule/:userId
       Response: { schedule[] }

POST   /maintenance/trigger-analysis
       Body: { userId? }
       Response: { success, message, stats }

GET    /maintenance/cron-status
       Response: { status: { job_name: boolean } }
```

### Frontend Component

**PredictiveAlerts.tsx** - Display alerts to users

```typescript
<PredictiveAlerts
  userId={currentUser.id}
  onBookContractor={(category) => navigateToBooking(category)}
/>
```

**Features**:

- Auto-refresh every 5 minutes
- Filter: Active / Dismissed alerts
- Unread count badge
- Expandable alert cards with actions
- "Book Contractor" quick action
- Risk level color coding
- Confidence percentage display
- Recommended actions list
- Auto-mark as read on expand

## Installation & Setup

### 1. Install Dependencies

```bash
cd backend
npm install node-cron nodemailer

# Update types
npm install --save-dev @types/node-cron
```

### 2. Environment Variables

Add to `.env`:

```bash
# Email notifications
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password

# Notification preferences (these can be extended)
NOTIFICATION_QUIET_HOURS_START=22:00
NOTIFICATION_QUIET_HOURS_END=08:00

# AI Configuration
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini
```

### 3. Database Migration

Run this SQL to create tables:

```bash
psql -d your_database -f backend/db/maintenance_schema.sql
```

Or use Supabase SQL editor to paste the contents.

### 4. Start Backend

```bash
cd backend
npm run dev
```

You should see in logs:

```
Backend live on port 5000
Initializing predictive maintenance systems...
[CRON] Initializing all scheduled jobs...
[CRON] Predictive maintenance job scheduled
[CRON] Notification delivery job scheduled
[CRON] Alert expiration job scheduled
```

### 5. Integration with DamageReport

Update `frontend/src/pages/DamageReport.tsx`:

```typescript
import { analyzeWithReasoning } from "@/services/enhancedAIService";

// When damage report submitted:
try {
  // Store to maintenance_history
  const { data: historyRecord } = await supabaseClient
    .from("maintenance_history")
    .insert({
      user_id: userId,
      damage_report_id: reportId,
      category: report.category,
      issue_description: report.description,
      repair_date: new Date().toISOString(),
      images: report.images,
    });

  // Then predictive analysis can use this data
} catch (error) {
  console.error("Error storing repair history:", error);
}
```

## Usage Scenarios

### Scenario 1: Seasonal Prevention

**Time**: March 15 (Spring)
**User**: John has had 3 roof repairs in last 5 years
**System**:

1. Detects spring season + roof repair history
2. Generates alert: "Spring is ideal time for roof inspection"
3. High confidence (90%) due to seasonal pattern
4. Sends email + voice notification
5. John clicks "Book Contractor" → pre-filled with roofer category

### Scenario 2: Pattern Detection

**User**: Sarah has increasing plumbing costs ($200 → $500 → $1200)
**System**:

1. Analyzes cost escalation trend
2. Generates alert: "Escalating plumbing issues detected"
3. Recommends preventive inspection before next big break
4. Medium-high confidence (75%)
5. Includes actions: "Get diagnostic inspection", "Consider replacement"

### Scenario 3: History-Based

**User**: Bob's HVAC breaks every 4 years
**Last repair**: 3 years, 11 months ago
**System**:

1. Calculates interval: ~4 years
2. Predicts: "HVAC maintenance needed within 1 month"
3. Confidence: 85% (based on clear pattern)
4. Sends notification with contractor recommendation

### Scenario 4: New User

**User**: Maria just signed up, no history
**System**:

1. Generates generic preventive alerts
2. "Schedule HVAC maintenance" (Low risk)
3. "Spring roof inspection" (if in spring)
4. Waits for first repair before AI analysis

## Testing

### Manual Trigger (in terminal)

```bash
# Test database connection
curl http://localhost:5000/health

# Trigger analysis for specific user
curl -X POST http://localhost:5000/api/ai/maintenance/trigger-analysis \
  -H "Content-Type: application/json" \
  -d '{"userId":"user123"}'

# Get alerts for user
curl http://localhost:5000/api/ai/maintenance/alerts/user123

# Check cron job status
curl http://localhost:5000/api/ai/maintenance/cron-status
```

### Frontend Testing

1. Create damage report with clear category/cost
2. Wait for daily cron (or manually trigger)
3. Navigate to alerts page
4. Should see prediction in unread
5. Click to expand and see reasoning
6. Click "Book Contractor" to test flow

### Test Email (Gmail)

1. Generate app password: accounts.google.com → Security
2. Add to .env: `EMAIL_PASSWORD=your-16-char-password`
3. Create account: `backend/services/notificationService.ts` uses Nodemailer
4. Test with: `await sendEmailNotification(...)`

## Monitoring

### Logs to Watch

```typescript
// Cron job execution
[CRON] Starting predictive maintenance analysis...
[CRON] Processing X users...
[CRON] Completed: X users, Y alerts generated, Z notifications sent

// Notification delivery
[CRON] Running notification delivery...
[CRON] Delivering X pending notifications...
[CRON] Notification delivery complete: Y/X successful

// Errors
[CRON] Error analyzing maintenance history: ...
[CRON] Error delivering pending notifications: ...
```

### Metrics to Track

In database queries:

```sql
-- Alerts generated per day
SELECT DATE(created_at), COUNT(*)
FROM predictive_alerts
GROUP BY DATE(created_at);

-- User engagement
SELECT engagement_type, COUNT(*)
FROM alert_engagement
GROUP BY engagement_type;

-- Average confidence scores
SELECT AVG(confidence_score), risk_level
FROM predictive_alerts
GROUP BY risk_level;

-- Notification success rate
SELECT sent_at IS NOT NULL, COUNT(*)
FROM predictive_alerts
GROUP BY sent_at IS NOT NULL;
```

## Troubleshooting

### Emails not sending

- Check EMAIL_USER and EMAIL_PASSWORD in .env
- Verify Gmail app password (not regular password)
- Check Nodemailer logs for SMTP errors
- Verify `notification_service` can access users.email

### No alerts generated

- Check user has maintenance_history records
- Run manual trigger: `/api/maintenance/trigger-analysis?userId=...`
- Check OpenAI API key works
- Verify GPT-4o-mini model is available

### Voice notifications silent

- Check OpenAI TTS API key
- Verify audio files storing to Supabase
- Check browser audio permissions
- Verify notification preferences enabled voice

### Cron jobs not running

- Check server logs for initialization
- Verify node-cron dependency installed
- Run `/api/maintenance/cron-status` to check
- Check server timezone is correct

### Alerts not being sent

- Check `unpushed_alerts` view has records
- Verify notification preferences set
- Check local time vs quiet hours
- Run manual: `/api/maintenance/trigger-analysis`

## Performance Considerations

### Optimization Tips

1. **Limit history analysis**: Only query last 20 repairs
2. **Batch notifications**: Send up to 100 per hour job
3. **Index frequently queried fields**: user_id, category, created_at
4. **Archive old alerts**: Run monthly cleanup of dismissed+expired
5. **Cache seasonal data**: Seasonal alerts same for all users in season

### Scaling

- **Small deployments**: Cron jobs on main server ✓
- **Large deployments**: Move cron to separate job service
- **Batch processing**: Process users in chunks if >10k users
- **Message queue**: For notification delivery at scale

## Future Enhancements

### Phase 2

- [ ] Machine learning model for confidence scoring
- [ ] SMS notifications (Twilio)
- [ ] Push notifications (Firebase)
- [ ] Contractor recommendation engine
- [ ] Cost trending analysis
- [ ] Budget forecasting

### Phase 3

- [ ] Integration with weather data (flood risk, etc)
- [ ] Insurance claim history analysis
- [ ] Neighborhood-based predictions (common issues in area)
- [ ] Smart scheduling (suggest best time for repairs)
- [ ] Automated contractor quotes

### Phase 4

- [ ] Computer vision on damage images
- [ ] IoT sensor integration (water sensors, temperature)
- [ ] Predictive maintenance contracts
- [ ] Warranty tracking
- [ ] Energy efficiency recommendations

## API Reference

See `/api/ai/maintenance/*` routes documented above.

## Support

For issues:

1. Check logs in `/logs` or server console
2. Query database directly to verify data
3. Test API endpoints with curl
4. Review error messages in response bodies
5. Check email/SMS provider status pages
