# Quick Start - Runtime Fixes Applied ⚡

## TL;DR - What Was Fixed

| Issue                       | Solution                                        | Status      |
| --------------------------- | ----------------------------------------------- | ----------- |
| React Router warnings       | Added v7 future flags to Router                 | ✅ Fixed    |
| TTS error spam              | Improved error detection to skip "interrupted"  | ✅ Fixed    |
| 500 errors with no context  | Added detailed logging to profile save endpoint | ✅ Fixed    |
| Missing env documentation   | Created `.env.example` with all required keys   | ✅ Fixed    |
| Inconsistent logging        | Created structured logger utility               | ✅ Fixed    |
| Supabase multiple instances | (Low priority - skip unless issues remain)      | ⏳ Optional |
| Clerk dev key warning       | (Expected in dev - ignore)                      | ℹ️ Normal   |
| Sentry blocked              | (Non-fatal - ignore)                            | ℹ️ Normal   |

---

## Setup (2 Minutes)

```bash
# 1. Create backend .env from example
cd backend
cp .env.example .env

# 2. Edit .env - fill in your actual values
# SUPABASE_URL, SUPABASE_SERVICE_KEY, CLERK_SECRET_KEY

# 3. Start backend
npm run dev

# 4. In another terminal, start frontend
cd frontend
npm run dev

# 5. Open http://localhost:5174
```

---

## Test Profile Save (2 Minutes)

1. **Open Browser DevTools:** Press F12 → Console tab
2. **Go to:** http://localhost:5174/contractor/step-1-profile
3. **Fill form:**
   - Name: John Doe
   - Age: 35
   - Phone: 555-1234
   - Experience: 10 years
4. **Click:** "Next: Qualifications"
5. **Watch Console For:**
   ```
   Sending profile data: {userId: "user_123", name: "John Doe", age: 35, phone: "555-1234"}
   Response status: 200
   Profile saved successfully: {...}
   ```
6. **Should redirect** to Step 2 and show success toast

---

## If Profile Save Fails

1. **Check Backend Logs** (backend terminal):

   ```
   [profile-basic] Missing required fields: {userId: false, ...}
   [profile-basic] Supabase error: ...
   ```

2. **Check Env Variables:**

   ```bash
   # In backend/.env - do you have:
   SUPABASE_SERVICE_KEY=?  # Not empty?
   CLERK_SECRET_KEY=?      # Not empty?
   ```

3. **Check Supabase:**
   - Does `contractor_profiles` table exist?
   - Do you have the right SERVICE_ROLE_KEY (not anon key)?

4. **Check Clerk:**
   - Is CLERK*SECRET_KEY the backend secret (sk_test*), not publishable?

---

## Files You Should Know About

### Frontend

- `src/App.tsx` - Router with future flags (line 290)
- `src/components/VoiceAssistant.tsx` - Better error handling (lines 50-52, 89-102)
- `src/pages/contractor/ContractorStep1Profile.tsx` - Profile form with logging

### Backend

- `.env.example` - Copy to `.env` and fill in values
- `routes/contractors.ts` - Profile save with detailed logs
- `utils/logger.ts` - Structured logging utility (NEW)

---

## Common Errors & Fixes

```
500 Error on POST /api/contractors/profile-basic
├─ Check logs: [profile-basic] Supabase error: ...
├─ If "relation does not exist" → Run migrations in Supabase
├─ If "SUPABASE_KEY undefined" → Add to .env
└─ If "permission denied" → Check Supabase RLS policies

Blank sections in app
├─ Check browser console: Any red errors?
├─ Check backend: Any 500 errors?
└─ Check .env: All required keys present?

Voice errors constantly
├─ Should be fixed now
├─ Check VoiceAssistant.tsx improved error handling
└─ Only shows real errors, not "interrupted"

Router warnings
├─ Should be gone now
├─ Check App.tsx has v7_startTransition, v7_relativeSplatPath flags
└─ If still there, clear browser cache (Ctrl+Shift+Delete)

Clerk warnings about dev keys
├─ Normal during development
├─ For production, get live keys from Clerk dashboard
└─ Update VITE_CLERK_PUBLISHABLE_KEY in .env
```

---

## Verify Fixes Working

```bash
# Test 1: Check logs are detailed ✅
npm run dev (backend)
# Submit form, should see [profile-basic] logs

# Test 2: Check router warnings gone ✅
# Open browser console, no "startTransition" warnings

# Test 3: Check voice errors reduced ✅
# TTS should work silently, errors only for real issues

# Test 4: Check env clarity ✅
# Is backend/.env.example present with all vars?
```

---

## What's New?

### New Files

- `backend/.env.example` - Environment template
- `backend/utils/logger.ts` - Logging system
- `RUNTIME_FIXES_COMPLETE.md` - Full documentation
- `RUNTIME_ISSUES_FIXED.md` - Detailed explanations
- `QUICK_START.md` - This file

### Updated Files

- `frontend/src/App.tsx` - Router future flags
- `frontend/src/components/VoiceAssistant.tsx` - Better errors
- `backend/routes/contractors.ts` - Detailed logging

---

## Next: Your App Should Now

✅ Save contractor profiles without mystery 500 errors  
✅ Show helpful error messages when something goes wrong  
✅ Have clean console without false warnings  
✅ Be ready for React Router v7 upgrade  
✅ Log detailed information for debugging

---

**Questions?** Check:

1. `RUNTIME_FIXES_COMPLETE.md` - Full explanations
2. Backend console - Detailed error logs
3. Browser console (F12) - Frontend logs
4. `.env` file - All keys present

Good luck! 🚀
