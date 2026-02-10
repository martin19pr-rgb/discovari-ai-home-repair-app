# Runtime Issues - Diagnosis & Fixes

This document explains the runtime issues you may encounter and the fixes that have been applied.

## Issues Fixed

### 1. ✅ React Router v7 Future Warnings

**What was happening:**

- Console warnings about `startTransition` and `relativeSplatPath` deprecation in React Router v6
- These are informational warnings about future changes in v7

**What we fixed:**

- Added future flags to the Router component in `App.tsx`
- Router now includes: `future={{ v7_startTransition: true, v7_relativeSplatPath: true }}`
- This suppresses warnings and makes the app ready for React Router v7 upgrade

**File changed:** `frontend/src/App.tsx`

---

### 2. ✅ VoiceAssistant Speech Synthesis Error Handling

**What was happening:**

- TTS (text-to-speech) errors were showing even for normal interruptions
- Generic error messages didn't help diagnose issues
- All errors triggered toast notifications

**What we fixed:**

- Improved error detection to skip "interrupted" errors (normal operation)
- Added error type checking to distinguish between actual errors and interruptions
- Only show toast notifications for real errors
- Better TypeScript types for SpeechSynthesisErrorEvent

**File changed:** `frontend/src/components/VoiceAssistant.tsx`

---

### 3. ✅ Backend Error Logging (Profile Save)

**What was happening:**

- 500 errors on `/api/contractors/profile-basic` with no detailed logging
- Hard to diagnose why profile saves were failing
- No context about what went wrong (Supabase error? Missing fields? Auth issue?)

**What we fixed:**

- Added comprehensive logging to track:
  - Which fields are missing
  - What values are being received
  - Supabase-specific errors with full context
  - Environment variables being used
- Better error responses that include details in development mode
- Validation logging before database calls

**File changed:** `backend/routes/contractors.ts` (profile-basic endpoint)

**Example console output now:**

```
[profile-basic] Saving profile for user: user_123
[profile-basic] Profile saved successfully for user: user_123
```

Or if there's an error:

```
[profile-basic] Supabase error: {
  "code": "42P01",
  "hint": "Table does not exist",
  "message": "relation \"contractor_profiles\" does not exist"
}
```

---

### 4. ✅ Backend Environment Configuration

**What was happening:**

- Backend .env might be missing critical keys
- Unclear what environment variables are needed
- 500 errors due to missing SUPABASE_KEY or CLERK_SECRET_KEY

**What we fixed:**

- Created `.env.example` with all required variables
- Added descriptive comments for each variable
- Clear indication of which keys are needed for what features

**File created:** `backend/.env.example`

**Setup instructions:**

1. Copy `.env.example` to `.env`:

   ```bash
   cp .env.example .env
   ```

2. Fill in your actual values:
   ```
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_SERVICE_KEY=your_service_role_key
   CLERK_SECRET_KEY=sk_test_your_secret_key
   ```

---

### 5. ✅ Backend Logging Utility

**What was happening:**

- Inconsistent logging across different routes
- Hard to filter important messages in console

**What we fixed:**

- Created `backend/utils/logger.ts` with structured logging
- Supports log levels: error, warn, info, debug
- Controlled by `LOG_LEVEL` environment variable
- Consistent format across all logs

**File created:** `backend/utils/logger.ts`

**Usage in backend routes:**

```typescript
import { logger } from "../utils/logger";

// In a route handler:
logger.info("Saving contractor profile", { userId: "123", name: "John" });
logger.error("Database error", { code: "ECONNREFUSED", message: err.message });
```

---

## Remaining Issues to Check

### Supabase Multiple Instances Warning

- **Status:** Low priority (doesn't break functionality)
- **Cause:** `supabutterbase` client might be instantiated in multiple places
- **Solution:** Ensure only one instance in `frontend/src/supabaseClient.ts`
- **Fix if needed:**

  ```typescript
  // frontend/src/supabaseClient.ts
  import { createClient } from "@supabase/supabase-js";

  export const supabase = createClient(
    import.meta.env.VITE_SUPABASE_URL,
    import.meta.env.VITE_SUPABASE_ANON_KEY,
  );
  ```

### Clerk Dev Keys Warning

- **Status:** Expected in development
- **Cause:** Using test/dev Clerk keys (limited to local testing)
- **Solution:** For production, get live keys from Clerk dashboard
- **For now:** Ignore if developing locally

### Sentry Blocked Requests

- **Status:** Non-fatal (error tracking service)
- **Cause:** Browser extensions blocking Sentry analytics
- **Solution:** Disable ad-blockers on localhost, or ignore
- **For now:** No action needed

---

## Testing the Fixes

### 1. Test Profile Save (Step 1)

```bash
# Terminal 1: Start backend
cd backend
npm run dev

# Terminal 2: Start frontend
cd frontend
npm run dev

# In browser: Go to http://localhost:5174/contractor/step-1-profile
# Fill in form and click "Next: Qualifications"
# Watch browser console (F12) for:
# - "Sending profile data: {...}"
# - "Response status: 200" (success) or error code
# - Success toast notification
```

### 2. Check Backend Logging

```bash
# Watch backend terminal output while submitting form
# You should see:
# [profile-basic] Saving profile for user: user_123
# [profile-basic] Profile saved successfully for user: user_123
```

### 3. Test VoiceAssistant (if using voice features)

```bash
# Open any page with VoiceAssistant
# Click microphone to speak
# TTS should work without error toasts
# Only show errors for actual failures (permissions, etc.)
```

---

## Environment Setup Checklist

- [ ] Backend .env created with all required keys
- [ ] SUPABASE_URL and SUPABASE_SERVICE_KEY set
- [ ] CLERK_SECRET_KEY set
- [ ] FRONTEND_URL set to http://localhost:5173
- [ ] Backend running on port 5000
- [ ] Frontend running on port 5173 or 5174
- [ ] Vite proxy configured to /api on backend

---

## Next Steps

1. **Update .env** - Copy `.env.example` to `.env` and fill in real values
2. **Test profile save** - Walk through the contractor onboarding steps
3. **Monitor logs** - Watch backend console for error details
4. **Fix API issues** - If you see 500 errors, logs will show exactly what's wrong
5. **Upgrade React Router** - When ready, upgrade to v7 to remove deprecation warnings

---

## Quick Reference: Common 500 Errors

| Error                      | Likely Cause                | Fix                           |
| -------------------------- | --------------------------- | ----------------------------- |
| "Table does not exist"     | Supabase migrations not run | Run migrations in Supabase    |
| "SUPABASE_KEY undefined"   | Missing env variable        | Add to `.env`                 |
| "Missing Clerk Secret Key" | CLERK_SECRET_KEY not set    | Add to `.env`                 |
| "permission denied"        | API role permissions        | Check Supabase RLS policies   |
| "JSON.parse error"         | Bad response format         | Check backend response format |

All errors will now be logged with full context, making diagnosis much easier!
