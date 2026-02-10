# Integration Guide: Predictive Maintenance with DamageReport

This guide shows how to integrate the predictive maintenance system with the existing damage reporting flow.

## Overview

When a user successfully submits a damage report, we want to:

1. Store their repair history for pattern analysis
2. Trigger immediate analysis if this is a significant issue
3. Show them any relevant maintenance alerts
4. Enable the predictive system to learn from new data

## Step 1: Update DamageReport Submission

In `frontend/src/pages/DamageReport.tsx`, after successful report submission:

```typescript
// After damage report is successfully created
try {
  // Submit report (existing code)
  const reportResponse = await fetch("/api/damage-reports", {
    method: "POST",
    body: JSON.stringify(reportData),
  });

  if (reportResponse.ok) {
    const report = await reportResponse.json();

    // NEW: Log to maintenance history
    await fetch("/api/damage-reports/log-maintenance-history", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        damageReportId: report.id,
        userId: currentUser.id,
        category: report.category, // e.g., "Roofing", "HVAC"
        issueDescription: report.description,
        severity: report.severity,
        estimatedCost: report.estimatedCost,
        images: report.imagePaths,
      }),
    });

    // Navigate to confirmation
    navigate("/report-submitted", { state: { report } });
  }
} catch (error) {
  console.error("Error submitting report:", error);
}
```

## Step 2: Create Maintenance Logger Endpoint

Add to `backend/routes/damageReports.ts` (or create it):

```typescript
import { supabaseAdmin } from "../services/supabaseAdmin";

// Log damage report to maintenance history
router.post("/damage-reports/log-maintenance-history", async (req, res) => {
  try {
    const {
      damageReportId,
      userId,
      category,
      issueDescription,
      severity,
      estimatedCost,
      images,
    } = req.body;

    if (!damageReportId || !userId) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    // Store in maintenance_history for predictive analysis
    const { data, error } = await supabaseAdmin
      .from("maintenance_history")
      .insert({
        user_id: userId,
        damage_report_id: damageReportId,
        category,
        issue_description: issueDescription,
        repair_date: new Date().toISOString(),
        repair_cost: estimatedCost || null,
        images: images || [],
      })
      .select("id")
      .single();

    if (error) throw error;

    // Trigger immediate analysis if high-severity repair
    if (severity === "high" || severity === "critical") {
      const { triggerManualAnalysis } =
        await import("../services/cronJobService");
      triggerManualAnalysis(userId).catch(console.error);
    }

    res.json({
      success: true,
      historyId: data.id,
      message: "Repair logged for maintenance analysis",
    });
  } catch (error: any) {
    console.error("Error logging maintenance history:", error);
    res.status(500).json({ error: error.message });
  }
});
```

## Step 3: Show Alerts on Report Confirmation

In `frontend/src/pages/ReportSubmitted.tsx` (or dashboard):

```typescript
import { useEffect, useState } from "react";
import { AlertCircle } from "lucide-react";

export const ReportSubmitted = () => {
  const [relatedAlerts, setRelatedAlerts] = useState([]);
  const { userId } = useAuth();

  useEffect(() => {
    // Fetch any relevant maintenance alerts
    const fetchAlerts = async () => {
      const response = await fetch(
        `/api/ai/maintenance/alerts/${userId}`
      );
      const data = await response.json();

      if (data.success && data.alerts.length > 0) {
        // Show only high-confidence recent alerts
        const recent = data.alerts.filter(
          (a) => a.confidence_score > 0.7 && !a.is_dismissed
        );
        setRelatedAlerts(recent);
      }
    };

    fetchAlerts();
  }, [userId]);

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Report Submitted</h1>

      {relatedAlerts.length > 0 && (
        <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded">
          <div className="flex gap-2 items-start">
            <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
            <div>
              <h3 className="font-semibold text-blue-900 mb-2">
                Related Maintenance Alerts
              </h3>
              <p className="text-blue-800 text-sm mb-3">
                Based on your repair history, here are some preventive
                maintenance recommendations:
              </p>
              <ul className="space-y-2">
                {relatedAlerts.map((alert) => (
                  <li
                    key={alert.id}
                    className="text-sm text-blue-800 flex items-start gap-2"
                  >
                    <span className="font-bold">•</span>
                    <span>{alert.risk_description}</span>
                  </li>
                ))}
              </ul>
              <button
                onClick={() => navigate("/maintenance-alerts")}
                className="mt-3 px-3 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm"
              >
                View All Alerts
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
```

## Step 4: Add Alert Badge to Navigation

In your main navigation component:

```typescript
import { Bell } from "lucide-react";

const NavBar = () => {
  const [unreadCount, setUnreadCount] = useState(0);
  const { userId } = useAuth();

  useEffect(() => {
    const checkAlerts = async () => {
      const response = await fetch(
        `/api/ai/maintenance/alerts/${userId}`
      );
      const data = await response.json();

      if (data.success) {
        const unread = data.alerts.filter(
          (a) => !a.is_read && !a.is_dismissed
        ).length;
        setUnreadCount(unread);
      }
    };

    checkAlerts();
    // Refresh every 5 minutes
    const interval = setInterval(checkAlerts, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [userId]);

  return (
    <nav className="bg-white shadow">
      {/* ... existing nav items ... */}

      <Link to="/maintenance-alerts" className="relative px-3 py-2 hover:bg-gray-100">
        <Bell className="w-6 h-6" />
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
            {unreadCount}
          </span>
        )}
      </Link>
    </nav>
  );
};
```

## Step 5: Add Route to App Navigation

In your routing setup (App.tsx or router config):

```typescript
import MaintenanceAlerts from "@/pages/MaintenanceAlerts";

// Add to route definitions
{
  path: "/maintenance-alerts",
  element: <MaintenanceAlerts />
}

// Or if using Clerk routing integration:
<Route path="/maintenance-alerts" element={<MaintenanceAlerts />} />
```

## Step 6: Update User Profile to Show Schedule

In `frontend/src/pages/Profile.tsx`:

```typescript
import { useEffect, useState } from "react";

const Profile = () => {
  const [schedule, setSchedule] = useState([]);
  const { userId } = useAuth();

  useEffect(() => {
    const fetchSchedule = async () => {
      const response = await fetch(
        `/api/ai/maintenance/schedule/${userId}`
      );
      const data = await response.json();
      setSchedule(data.schedule || []);
    };

    fetchSchedule();
  }, [userId]);

  return (
    <div className="p-6">
      {/* ... existing profile content ... */}

      <div className="mt-8 p-4 bg-gray-50 rounded">
        <h3 className="font-semibold mb-4">Maintenance Schedule</h3>
        {schedule.length === 0 ? (
          <p className="text-gray-600 text-sm">
            Schedule will be populated after your first repair report
          </p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="text-left py-2">Category</th>
                <th className="text-left py-2">Frequency</th>
                <th className="text-left py-2">Last Service</th>
                <th className="text-left py-2">Next Due</th>
              </tr>
            </thead>
            <tbody>
              {schedule.map((s) => (
                <tr key={s.id} className="border-b">
                  <td className="py-2">{s.category}</td>
                  <td className="py-2">
                    Every {s.recommended_frequency_days} days
                  </td>
                  <td className="py-2">
                    {new Date(s.last_service_date).toLocaleDateString()}
                  </td>
                  <td className="py-2">
                    {new Date(s.next_service_date).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
```

## Step 7: Add to Dashboard

In your main dashboard:

```typescript
const Dashboard = () => {
  const [alertCount, setAlertCount] = useState(0);
  const { userId } = useAuth();

  useEffect(() => {
    const checkAlerts = async () => {
      const response = await fetch(
        `/api/ai/maintenance/alerts/${userId}`
      );
      const data = await response.json();
      const activeAlerts = data.alerts.filter(a => !a.is_dismissed);
      setAlertCount(activeAlerts.length);
    };

    checkAlerts();
  }, [userId]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
      {/* ... existing cards ... */}

      <div className="bg-orange-50 rounded-lg p-6 border border-orange-200">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-orange-600 text-sm font-medium mb-1">
              Maintenance Alerts
            </p>
            <p className="text-3xl font-bold text-orange-900">{alertCount}</p>
          </div>
          <Bell className="w-8 h-8 text-orange-500" />
        </div>
        <Link
          to="/maintenance-alerts"
          className="text-orange-600 text-sm font-medium mt-3 hover:underline"
        >
          View Alerts →
        </Link>
      </div>
    </div>
  );
};
```

## Testing Checklist

- [ ] Submit a damage report
- [ ] Verify it appears in `maintenance_history` table
- [ ] Wait for daily cron (or trigger manually)
- [ ] Check alerts appear in `/maintenance-alerts`
- [ ] Click alert to expand and see details
- [ ] Click "Book Contractor" button
- [ ] Mark alert as read
- [ ] Dismiss and verify it appears in "Dismissed" tab
- [ ] Check email notification arrived
- [ ] Check voice notification plays (if enabled)

## Environment Setup

Ensure these are in your `.env` files:

**Backend `.env`**:

```
OPENAI_API_KEY=sk-...
SUPABASE_URL=https://...
SUPABASE_ANON_KEY=eyJ...
EMAIL_USER=your@gmail.com
EMAIL_PASSWORD=app-password
FRONTEND_URL=http://localhost:5175
```

**Frontend `.env`** (if needed):

```
VITE_API_URL=http://localhost:5000
```

## Troubleshooting

### Alerts not appearing

1. Check `maintenance_history` has records
2. Run: `curl http://localhost:5000/api/ai/maintenance/trigger-analysis`
3. Check backend logs for errors
4. Verify cron jobs are running: `curl http://localhost:5000/api/ai/maintenance/cron-status`

### Email not sending

1. Verify EMAIL_USER and EMAIL_PASSWORD in .env
2. Use Gmail app password (not regular password)
3. Check [Gmail security settings](https://myaccount.google.com/security)

### Voice notifications silent

1. Check browser audio permissions
2. Check user notification preferences (voice enabled)
3. Verify OpenAI API key works
4. Check Supabase storage has audio files

## Next Steps

After integration is working:

1. **Monitor Performance**:
   - Check cron job logs
   - Monitor database query performance
   - Track email delivery rates

2. **Gather User Feedback**:
   - Are predictions accurate?
   - Are notifications timely?
   - What should be improved?

3. **Optimize**:
   - Adjust alert frequency
   - Refine seasons definitions
   - Add more pattern detection

4. **Extend**:
   - Add SMS notifications
   - Integrate weather data
   - Add contractor ratings

---

For more details, see `PREDICTIVE_MAINTENANCE_GUIDE.md`
