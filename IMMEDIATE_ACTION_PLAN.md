# Quick Fix: Contractor Profile Setup - Action Plan

## 🔴 CRITICAL: Database Migration Required

Your contractor profile save is failing because the database table is missing required columns. Follow these steps immediately:

### STEP 1: Apply Database Migration to Supabase ⭐ DO THIS FIRST

1. Go to [Supabase Dashboard](https://supabase.com)
2. Select your project: `lidsdemzcvywaohkezym`
3. Go to **SQL Editor**
4. Create new query and run this SQL

```sql
-- Add missing profile fields to contractor_profiles table
ALTER TABLE contractor_profiles
ADD COLUMN IF NOT EXISTS name TEXT,
ADD COLUMN IF NOT EXISTS age INTEGER CHECK (age >= 18 AND age <= 120),
ADD COLUMN IF NOT EXISTS phone TEXT,
ADD COLUMN IF NOT EXISTS email TEXT,
ADD COLUMN IF NOT EXISTS bio TEXT,
ADD COLUMN IF NOT EXISTS years_of_experience INTEGER CHECK (years_of_experience >= 0 AND years_of_experience <= 70);

-- Create performance indexes
CREATE INDEX IF NOT EXISTS idx_contractor_name ON contractor_profiles(name);
CREATE INDEX IF NOT EXISTS idx_contractor_phone ON contractor_profiles(phone);
```

1. Click **Execute**
2. You should see ✅ Success message

### STEP 2: Restart Backend Server

Open a new PowerShell terminal

```powershell
cd "c:\Users\My laptop\Downloads\SUPPORTING DOCS\home-repair-ai\backend"
npm run dev
```

**Wait for this output message:**

```text
Backend live on port 5000
Initializing predictive maintenance systems...
```

If it hangs or shows errors, check `.env` file for missing variables.

### STEP 3: Test in Browser

1. Make sure **Frontend** is running on `http://localhost:5173`
2. Navigate to **Contractor Onboarding → Step 1: Profile**
3. Fill in the form:
   - Full Name ✓
   - Age (18+) ✓
   - Phone Number ✓
   - Years of Experience ✓
   - Bio (optional)
4. Click **Next**

### Expected Result ✅

- Form submits without 500 error
- See: _"Profile saved! Let's verify your qualifications."_
- Navigates to Step 2: Qualifications

---

## What Was Fixed

The issue has been resolved with code and database updates

### Code Changes

1. **Backend Route** (`backend/routes/contractors.ts`):
   - ✅ Enhanced POST `/api/contractors/profile-basic` endpoint
   - ✅ Improved validation and error handling
   - ✅ Added support for email, yearsExperience, bio fields
   - ✅ Fixed Supabase upsert parameters

2. **Frontend** (`frontend/src/pages/contractor/ContractorStep1Profile.tsx`):
   - ✅ Now sends all profile fields including yearsExperience
   - ✅ Better error handling with user-friendly messages

3. **Database Migration** (`backend/db/add_contractor_profile_fields.sql`):
   - ✅ New SQL migration file created
   - ✅ Adds all missing columns to contractor_profiles table

### Why 500 Error Occurred

```text
Profile Save Flow:
Frontend → POST /api/contractors/profile-basic
  ↓
Backend tries to INSERT into contractor_profiles table
  ↓
Table is MISSING columns: name, age, phone, email, bio, years_of_experience
  ↓
Supabase returns 500 error ❌
```

Now that columns are added, the flow will work:

```text
Profile Save Flow (FIXED):
Frontend → POST /api/contractors/profile-basic
  ↓
Backend INSERT into contractor_profiles table
  ↓
All columns exist → Data saves successfully ✅
```

---

## Troubleshooting

### Backend Still Won't Start

Check these in `.env`

```bash
SUPABASE_URL=https://lidsdemzcvywaohkezym.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIs...
CLERK_PUBLISHABLE_KEY=pk_test_...
```

### Still Getting 500 Error After Migration

1. **Hard refresh frontend** `Ctrl+Shift+Delete` in browser, clear all, then reload
2. **Check Supabase logs** in Supabase Dashboard → Logs → Check for SQL errors
3. **Check backend console** for error details
4. **Restart backend server** Kill `npm run dev` and restart

### Profile Not Saving

Verify form validation

- ✅ Full Name: Not empty
- ✅ Age: Between 18-120
- ✅ Phone: Valid format (digits, spaces, dashes, plus)
- ✅ Years of Experience: 0-70

---

## Files Modified This Session

```text
✅ CREATED:
   └─ backend/db/add_contractor_profile_fields.sql
   └─ CONTRACTOR_PROFILE_FIX.md

✏️ MODIFIED:
   └─ backend/routes/contractors.ts (enhanced profile endpoints)
   └─ frontend/src/pages/contractor/ContractorStep1Profile.tsx
```

---

**Note**: After applying the migration and restarting the backend, the contractor profile setup should work smoothly. You'll be able to save profile information and proceed to the qualifications step.
