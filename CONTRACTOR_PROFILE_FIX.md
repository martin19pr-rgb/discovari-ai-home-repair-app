# Contractor Profile Setup - Issue Resolution

## Problem

You were getting a 500 Server Error when trying to save contractor profile information during the contractor onboarding Step 1. The error messages indicated:

- `Failed to load resource: the server responded with a status of 500 (Internal Server Error)`
- `http proxy error: /api/contractors/profile-basic AggregateError [ECONNREFUSED]`

## Root Cause

The `contractor_profiles` database table was missing the columns needed to store contractor profile data:

- `name`
- `age`
- `phone`
- `email`
- `bio`
- `years_of_experience`

When the backend tried to insert data into these non-existent columns, the Supabase insert failed.

## Solution Applied

### 1. Database Migration

Created `backend/db/add_contractor_profile_fields.sql` with the following changes:

- Added `name TEXT` column
- Added `age INTEGER CHECK (age >= 18 AND age <= 120)` column
- Added `phone TEXT` column
- Added `email TEXT` column
- Added `bio TEXT` column
- Added `years_of_experience INTEGER` column
- Created indexes for performance

### 2. Backend API Fixes

Updated `backend/routes/contractors.ts`:

#### POST /api/contractors/profile-basic

- Enhanced validation for age, phone format
- Added support for optional fields (email, bio, yearsExperience)
- Improved error handling and logging
- Fixed upsert to properly handle all fields
- Returns proper success response with `contractorId`

#### GET /api/contractors/profile

- Updated to return all profile fields including newly added columns
- Maps `years_of_experience` to `yearsExperience` for API consistency
- Returns sensible defaults for missing fields

### 3. Improved Error Handling

- Better logging for debugging
- Development mode shows detailed error information
- Proper HTTP status codes (400 for validation, 500 for server errors)

## Next Steps to Complete

### Step 1: Apply Database Migration

Run this SQL in your Supabase SQL Editor:

```sql
-- Run in Supabase: SQL Editor
ALTER TABLE contractor_profiles
ADD COLUMN IF NOT EXISTS name TEXT,
ADD COLUMN IF NOT EXISTS age INTEGER CHECK (age >= 18 AND age <= 120),
ADD COLUMN IF NOT EXISTS phone TEXT,
ADD COLUMN IF NOT EXISTS email TEXT,
ADD COLUMN IF NOT EXISTS bio TEXT,
ADD COLUMN IF NOT EXISTS years_of_experience INTEGER CHECK (years_of_experience >= 0 AND years_of_experience <= 70);

CREATE INDEX IF NOT EXISTS idx_contractor_name ON contractor_profiles(name);
CREATE INDEX IF NOT EXISTS idx_contractor_phone ON contractor_profiles(phone);
```

### Step 2: Restart Backend Server

```bash
cd backend
npm run dev
```

Expected output:

```
[INFO] ts-node-dev watching file updates...
Backend live on port 5000
Initializing predictive maintenance systems...
[CRON] Initializing all scheduled jobs...
[CRON] All jobs initialized successfully
```

### Step 3: Test the Fix

1. Go to the contractor onboarding page (Step 1: Profile)
2. Fill in:
   - Full Name
   - Age (18+)
   - Phone Number
   - Years of Experience
   - Bio (optional)
3. Click "Next" or "Continue"

Expected result:

- Profile data is saved
- Success toast notification appears
- Navigation to Step 2 (Qualifications)

## Files Modified

- `backend/db/add_contractor_profile_fields.sql` - NEW: Database migration
- `backend/routes/contractors.ts` - MODIFIED: Profile endpoints with enhanced validation and error handling

## Verification Checklist

- [ ] Database migration applied in Supabase
- [ ] Backend server started successfully on port 5000
- [ ] Frontend still running on port 5173
- [ ] Profile form submits without 500 errors
- [ ] Profile data persists across page reloads
- [ ] Can proceed to Step 2 after saving profile

## Common Issues & Fixes

### Issue: Backend won't start

**Solution**: Check `.env` file has these variables set:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `CLERK_PUBLISHABLE_KEY`

### Issue: Still getting 500 error

**Solution**:

1. Check Supabase logs in Settings → Logs
2. Verify migration was applied (check contractor_profiles table schema)
3. Check backend terminal for error messages
4. Clear browser cache and try again

### Issue: Profile data not saving

**Solution**: Verify all required fields are provided:

- Full Name: required
- Age: required (18-120)
- Phone: required (valid format)
- Years of Experience: required

## Additional Notes

- The backend now properly validates all input before saving
- Phone number format validation: allows digits, spaces, hyphens, plus, parentheses
- Age validation: 18-120 range (checked both client and server side)
- All database columns have proper constraints for data integrity
- Service role bypass is properly configured in RLS policies

---

**Status**: Ready for testing after applying database migration
