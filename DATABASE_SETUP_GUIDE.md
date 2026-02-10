# Database Setup & Migration Guide

## Current Status

✅ **Backend Server**: Running on `http://localhost:5000`
✅ **Supabase Connection**: Verified working
⏳ **Database Tables**: Need to be created via migration
⏳ **Frontend**: Not yet started

---

## Step 1: Run Database Migrations in Supabase

### Access Supabase Dashboard

1. Go to [https://app.supabase.com](https://app.supabase.com)
2. Select your project: **home-repair-ai** (or your project name)
3. Click **SQL Editor** in the left sidebar
4. Click **New query** button

### Run Migration SQL

Copy and paste the following SQL into the query editor:

```sql
-- Enable extensions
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

-- Contractor profiles table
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
  name TEXT,
  age INTEGER CHECK (age >= 18 AND age <= 120),
  phone TEXT,
  email TEXT,
  bio TEXT,
  years_of_experience INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Damage reports table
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

-- Bookings table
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

-- Payments table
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

-- Predictive alerts table (for maintenance warnings)
CREATE TABLE IF NOT EXISTS predictive_alerts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  alert_type TEXT NOT NULL,
  category TEXT,
  risk_description TEXT,
  risk_level TEXT,
  predicted_timeframe TEXT,
  recommended_actions TEXT,
  expires_at TIMESTAMPTZ,
  is_dismissed BOOLEAN DEFAULT FALSE,
  dismissed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Unpushed alerts table (for notification delivery tracking)
CREATE TABLE IF NOT EXISTS unpushed_alerts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  alert_type TEXT NOT NULL,
  message TEXT NOT NULL,
  priority TEXT DEFAULT 'medium',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  pushed_at TIMESTAMPTZ,
  status TEXT DEFAULT 'pending'
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_users_clerk_id ON users(clerk_user_id);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_contractor_profiles_status ON contractor_profiles(status);
CREATE INDEX IF NOT EXISTS idx_reports_user_id ON reports(user_id);
CREATE INDEX IF NOT EXISTS idx_bookings_homeowner_id ON bookings(homeowner_id);
CREATE INDEX IF NOT EXISTS idx_bookings_contractor_id ON bookings(contractor_id);
CREATE INDEX IF NOT EXISTS idx_alerts_user_id ON predictive_alerts(user_id);
CREATE INDEX IF NOT EXISTS idx_unpushed_alerts_user_id ON unpushed_alerts(user_id);

-- Enable Row Level Security (RLS) for alerts table
ALTER TABLE public.unpushed_alerts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Alerts RLS" ON public.unpushed_alerts
  FOR ALL USING (auth.uid() = user_id);
```

### Execute the Query

1. Click the **Run** button (or press `Ctrl+Enter`)
2. You should see: ✅ **Success** (with a checkmark)
3. In the left panel, you should now see all new tables listed:
   - `users`
   - `contractor_profiles`
   - `reports`
   - `bookings`
   - `payments`
   - `predictive_alerts`
   - `unpushed_alerts`

---

## Step 2: Verify Database Connection

The backend has already been started with enhanced error handling. Test the connection:

### Option A: PowerShell (Windows)

```powershell
$response = Invoke-WebRequest -Uri "http://localhost:5000/test-supabase" -UseBasicParsing
Write-Host $response.Content
```

### Expected Response (after migrations applied)

```json
{
  "success": true,
  "connected": true,
  "message": "Supabase connection working! ✅ All systems ready.",
  "tablesCreated": true,
  "recordCount": 0
}
```

### Option B: Browser

Open: `http://localhost:5000/test-supabase`

You should see the JSON response above.

---

## Step 3: Start the Frontend Development Server

Open a **new terminal** and run:

```bash
cd frontend
npm run dev
```

You should see:

```
VITE v5.x.x  ready in XXX ms

➜  Local:   http://localhost:5173/
➜  press h + enter to show help
```

---

## Step 4: Test Contractor Onboarding Flow

1. Open browser: `http://localhost:5173`
2. Navigate to contractor signup or step 1: `http://localhost:5173/contractor/step-1-profile`
3. Fill in the form:
   - **Name**: Your name
   - **Age**: 25-65 (must be 18-120)
   - **Phone**: 1234567890
   - **Email**: your_email@example.com
   - **Bio**: Your experience
   - **Years of Experience**: 5-50

4. Click **Next** button
5. Monitor console output:

### Backend Console (where `npm run dev` is running)

Watch for:

```
[profile-basic] ===== REQUEST START =====
[profile-basic] Received payload: {...}
[profile-basic] ✅ Validation passed for user: [user-id]
[profile-basic] 📊 Attempting Supabase upsert with data: {...}
[profile-basic] ✅ Supabase upsert successful
[profile-basic] ✅ Response sent to client: HTTP 200
```

### Frontend Browser Console (Press F12)

Watch for:

```
[handleNext] 📤 Sending profile data: {...}
[handleNext] 📨 Response received: {status: 200}
[handleNext] ✅ Profile saved successfully!
```

---

## Step 5: Monitor Cron Jobs

The backend automatically runs 3 scheduled jobs:

| Job                        | Schedule      | Purpose                          |
| -------------------------- | ------------- | -------------------------------- |
| **Predictive Maintenance** | Daily at 8 AM | Analyze user maintenance history |
| **Notification Delivery**  | Every hour    | Send pending alerts              |
| **Alert Expiration**       | Daily at 2 AM | Archive old alerts               |

### Expected Console Output

When you start the backend, you'll see:

```
[CRON] Initializing all scheduled jobs...
[CRON] Predictive maintenance job scheduled
[CRON] Notification delivery job scheduled
[CRON] Alert expiration job scheduled
[CRON] All jobs initialized successfully
```

### Error Handling

If tables don't exist yet, cron jobs will log:

```
[CRON] ℹ️  unpushed_alerts table not found. Migration may not be applied yet.
[CRON] Please run migrations in Supabase SQL Editor to enable notifications.
```

**This is normal!** The jobs will continue running and will work once migrations are applied.

---

## Troubleshooting

### Issue: 500 Error when saving profile

**Check backend logs for**:

- `[profile-basic] ❌` errors
- `Supabase error` with `code` field
- `PGRST205` = table doesn't exist (run migrations)

### Issue: "Network error" on frontend

**Verify**:

1. Backend is running: `http://localhost:5000/health` should return `{"status":"ok"}`
2. Frontend is running: `http://localhost:5173` should load
3. Vite proxy is working: Check browser DevTools Network tab for `/api/` requests

### Issue: Supabase connection refused

**Check**:

1. `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in `.env`
2. Supabase project status at https://app.supabase.com
3. Network connectivity from your machine

### Issue: "Table not found" (PGRST205)

**Solution**: Run the migrations SQL from Step 1 above

---

## Environment Variables Required

The backend needs these in `.env`:

```
# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...your-key...

# Clerk Authentication
CLERK_SECRET_KEY=sk_test_...
CLERK_PUBLISHABLE_KEY=pk_test_...

# Email/Notifications (Optional)
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
OPENAI_API_KEY=sk-...
```

Verify these are all set:

```bash
cat .env | grep -E "SUPABASE|CLERK|EMAIL|OPENAI"
```

---

## Next Steps

After completing all steps:

1. ✅ Migrations applied in Supabase
2. ✅ Backend running with error handling
3. ✅ Frontend development server running
4. ✅ Test contractor onboarding flow (Step 1 → Step 2)
5. 📌 If successful → proceed to Step 3, Step 4, etc.

**You're ready to test the full contractor onboarding workflow!** 🚀

---

## Quick Reference Commands

```bash
# Backend console
cd backend
npm run dev          # Start with file watching
npx tsc --noEmit    # Check for TypeScript errors

# Frontend console (new terminal)
cd frontend
npm run dev          # Start Vite dev server

# Test Supabase connection
curl http://localhost:5000/test-supabase

# Kill process on port 5000
npx kill-port 5000

# Check environment variables
cat .env | grep SUPABASE
```

---

Last Updated: February 8, 2026
Backend Error Handling: Enhanced with PGRST205 table checks
Cron Jobs: Running with graceful degradation
