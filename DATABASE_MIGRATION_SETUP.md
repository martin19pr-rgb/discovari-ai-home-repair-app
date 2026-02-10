# 🔧 Database Migration Setup Guide

## The Problem

You're getting a 500 error when trying to save contractor profile information because the required database tables haven't been created yet in Supabase.

## The Solution: Run Migrations in Supabase

### Quick Check: Are migrations applied?

1. **Option A: Auto-Check Endpoint**
   - Open your browser and go to: `http://localhost:5001/api/db-verify`
   - This will show you the status of all required tables
   - Look for green checkmarks (✅) or red X marks (❌)

2. **Option B: Manual Check**
   - Open Supabase Dashboard
   - Select your project
   - Go to **Table Editor** on the left
   - Look for tables: `contractor_profiles`, `contractor_qualifications`, `bookings`, `users`
   - If missing, follow the steps below

---

## Step-by-Step: Apply Migrations

### Step 1: Open Supabase Dashboard

- Go to: https://app.supabase.com
- Log in with your account
- Select your "Discovari AI" project

### Step 2: Open SQL Editor

- In the left sidebar, click **"SQL Editor"**
- Click **"New Query"** button (top right)
- A blank SQL editor will open

### Step 3: Copy Migration SQL

**Option A: From File**

- Open: `backend/db/migrations.sql` in your project
- Select all code (Ctrl+A or Cmd+A)
- Copy it (Ctrl+C or Cmd+C)

**Option B: From This File**

- Scroll to bottom of this document
- Find the SQL code block
- Copy the entire SQL

### Step 4: Paste into Supabase

- In Supabase SQL Editor, paste the SQL
- You should see the full SQL migration script

### Step 5: Run the Migration

- Click the blue **"Run"** button (or press Ctrl+Enter)
- Wait for it to complete (should take a few seconds)
- You should see: **"Success!"** message

### Step 6: Verify Success

- Go to **Table Editor** in left sidebar
- Scroll through and verify these tables exist:
  - ✅ `contractor_profiles`
  - ✅ `contractor_qualifications`
  - ✅ `bookings`
  - ✅ `users` (should already exist)

### Step 7: Test the Connection

- In your browser, go to: `http://localhost:5001/api/db-verify`
- All tables should show ✅ yes/true

### Step 8: Retry Your Profile Save

- Go back to your app
- Try saving the contractor profile again
- Should work now! ✅

---

## If Something Goes Wrong

### Problem: "Already exists" error

**Solution**: This is fine! It means the migration ran before. Just try saving your profile.

### Problem: "Permission denied" error

**Solution**:

1. Make sure you're using the correct Supabase account
2. Check that you have Editor or Admin role in the project
3. Go to Project Settings → Members to verify

### Problem: Still getting 500 error

**Solution**:

1. Refresh your browser (F5)
2. Clear your browser cache (Ctrl+Shift+Del)
3. Restart your backend server (`npm run dev` in backend folder)
4. Try saving again

### Problem: Can't find the migrations file

**Solution**:

- File path: `backend/db/migrations.sql`
- Alternative: Copy the SQL code from bottom of this document

---

## What Each Table Does

| Table                       | Purpose                                                        |
| --------------------------- | -------------------------------------------------------------- |
| `contractor_profiles`       | Stores contractor basic info (name, email, phone, experience)  |
| `contractor_qualifications` | Stores contractor credentials and certifications               |
| `bookings`                  | Stores appointment bookings between homeowners and contractors |
| `users`                     | Supabase auth users (already exists)                           |

---

## Why This is Needed

Your backend needs to save contractor profiles to the database. The migrations.sql file creates:

1. **Tables** - The structure where data is stored
2. **Indexes** - Fast lookup of data
3. **Row-Level Security** - Privacy rules for who can see what
4. **Triggers** - Automatic timestamps (created_at, updated_at)

Without these, the backend has nowhere to save the profile information.

---

## Troubleshooting Commands

**Check server logs:**

```bash
# Terminal where backend is running
# Look for messages about "contractor_profiles"
# Should eventually show success after migration is applied
```

**Check database status:**

- Visit: http://localhost:5001/api/db-verify
- Shows real-time status of all tables

**Reset and try again:**

```bash
# Clear browser cache
# In DevTools Console:
localStorage.clear()
sessionStorage.clear()

# Refresh page
F5 or Cmd+R
```

---

## Success! 🎉

Once all tables are created, you should be able to:

- ✅ Save contractor profile information
- ✅ Move to the next step in onboarding
- ✅ Upload qualifications
- ✅ Continue the contractor workflow

---

## Need More Help?

- **Supabase Docs**: https://supabase.com/docs
- **SQL Reference**: https://www.postgresql.org/docs/current/sql-commands.html
- **Check endpoint**: http://localhost:5001/api/db-verify
- **Status endpoint**: http://localhost:5001/api/db-status

---

## The SQL Migration (If Needed to Copy)

If you can't find the `migrations.sql` file, here's the essential SQL to run:

```sql
-- Contractor Profiles Table
CREATE TABLE IF NOT EXISTS contractor_profiles (
  user_id UUID NOT NULL PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT,
  age INTEGER,
  phone TEXT,
  email TEXT,
  bio TEXT,
  years_of_experience INTEGER DEFAULT 0,
  plumbing_role VARCHAR,
  electrical_role VARCHAR,
  hvac_role VARCHAR,
  roofing_role VARCHAR,
  appliance_role VARCHAR,
  location_city VARCHAR,
  location_state VARCHAR,
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  status VARCHAR DEFAULT 'pending',
  qualifications_verified BOOLEAN DEFAULT false,
  profile_step INTEGER DEFAULT 0,
  headshot_url TEXT,
  verification_documents JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Contractor Qualifications Table
CREATE TABLE IF NOT EXISTS contractor_qualifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contractor_id UUID NOT NULL REFERENCES contractor_profiles(user_id) ON DELETE CASCADE,
  qualification_type VARCHAR NOT NULL,
  institution TEXT,
  issued_date DATE,
  expiry_date DATE,
  document_url TEXT,
  verified BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Bookings Table
CREATE TABLE IF NOT EXISTS bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  homeowner_id UUID NOT NULL REFERENCES auth.users(id),
  contractor_id UUID REFERENCES contractor_profiles(user_id),
  service_type VARCHAR,
  status VARCHAR DEFAULT 'pending',
  scheduled_date DATE,
  estimated_hours INTEGER,
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create Indexes
CREATE INDEX IF NOT EXISTS idx_contractor_profiles_status ON contractor_profiles(status);
CREATE INDEX IF NOT EXISTS idx_contractor_profiles_location ON contractor_profiles(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_contractor_qualifications_contractor ON contractor_qualifications(contractor_id);
CREATE INDEX IF NOT EXISTS idx_bookings_homeowner ON bookings(homeowner_id);
CREATE INDEX IF NOT EXISTS idx_bookings_contractor ON bookings(contractor_id);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);

-- Enable Row Level Security
ALTER TABLE contractor_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE contractor_qualifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;

-- Create policies (optional - allows public read, authenticated write)
CREATE POLICY "Public can view contractor profiles" ON contractor_profiles FOR SELECT USING (true);
CREATE POLICY "Contractors can update own profile" ON contractor_profiles FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can view own qualifications" ON contractor_qualifications FOR SELECT USING (contractor_id = auth.uid());
CREATE POLICY "Users can insert own qualifications" ON contractor_qualifications FOR INSERT WITH CHECK (contractor_id = auth.uid());

CREATE POLICY "Users can view own bookings" ON bookings FOR SELECT USING (homeowner_id = auth.uid() OR contractor_id = auth.uid());
CREATE POLICY "Users can insert bookings" ON bookings FOR INSERT WITH CHECK (true);
```

**Copy this, paste it into Supabase SQL Editor, click Run, and you're done!**

---

## After Migration Success

✅ All contractor profile saves will work  
✅ Data persists in the database  
✅ You can move to the next step (qualifications upload)  
✅ The full contractor onboarding workflow is ready

---

**Status**: Follow these steps and your profile saving issue will be resolved! 🚀
