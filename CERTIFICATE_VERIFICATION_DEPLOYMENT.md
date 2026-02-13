# 🚀 Certificate Verification System - Deployment Checklist

## ✅ Pre-Deployment Verification

**Files Created/Modified:**
- ✓ `backend/services/certificateVerificationService.ts` (NEW)
- ✓ `backend/services/tradeLicenseDatabase.ts` (NEW)
- ✓ `backend/routes/contractors.ts` (ENHANCED with 3 new endpoints)
- ✓ `backend/db/contractor_verification_schema.sql` (UPDATED)
- ✓ `frontend/src/pages/contractor/ContractorUnifiedOnboarding.tsx` (ENHANCED)
- ✓ `frontend/src/App.tsx` (No changes needed)
- ✓ `CERTIFICATE_VERIFICATION_SYSTEM.md` (Documentation)

---

## 🔧 Deployment Steps

### Step 1: Apply Database Migration (REQUIRED)
```
1. Go to Supabase Dashboard
2. Navigate to SQL Editor
3. Click "New Query"
4. Copy contents of: backend/db/contractor_verification_schema.sql
5. Execute the script
6. Verify no errors (should see "success" message)
```

**What This Does:**
- Adds 4 new columns to contractor_profiles table
- Creates certificate_verifications audit table
- Sets up auto-approval triggers
- Creates performance indexes

**Verification:**
```sql
-- Run in Supabase SQL Editor to verify:
SELECT column_name FROM information_schema.columns 
WHERE table_name = 'contractor_profiles' 
AND column_name IN ('certificate_verification_score', 'auto_verified');
-- Should return 2 rows
```

### Step 2: Install Claude API Dependency
```bash
cd backend
npm install @anthropic-ai/sdk
```

**Verify Installation:**
```bash
npm list @anthropic-ai/sdk
# Should show version 0.20.0 or higher
```

### Step 3: Add Environment Variables
```bash
# In backend/.env or .env.local
ANTHROPIC_API_KEY=your_key_here
```

**Get API Key:**
1. Go to https://console.anthropic.com
2. Create account or login
3. Generate API key
4. Copy to your .env file

### Step 4: Test Backend Endpoints
```bash
cd backend
npm run dev
```

**Test Endpoints:**

**A) Supported Trades:**
```bash
curl http://localhost:3000/api/contractors/supported-trades
# Response: { trades: [...], count: 10 }
```

**B) Quick Verification (requires certificate image):**
```bash
curl -X POST http://localhost:3000/api/contractors/verify-certificate-quick \
  -F "certificate=@path/to/certificate.jpg" \
  -F "userId=test_user_id" \
  -F "tradeType=electrician"
# Response: { success: true, trustScore: 85, ... }
```

### Step 5: Start Frontend
```bash
cd frontend
npm run dev
```

**Verify:**
- Application loads without errors
- Onboarding page accessible
- Certificate upload form visible
- "Verify Certificate Now" button present

---

## 🧪 Testing Checklist

### Test 1: Certificate Upload
```
1. Go to Contractor Onboarding page
2. Fill in basic info
3. Upload contractor certificate (PDF/image)
4. ✓ File should appear with checkmark
5. ✓ File size under 10MB
```

### Test 2: Auto-Save
```
1. Fill in a form field
2. Wait 5 seconds
3. ✓ Should see "✓ Auto-saved at HH:MM"
4. Refresh page
5. ✓ Field value should be preserved
```

### Test 3: Certificate Verification
```
1. Upload a certificate image
2. Click "Verify Certificate Now (Instant)"
3. Wait 2-5 seconds
4. ✓ Verification results display instantly
5. ✓ Trust score between 0-100
6. ✓ Algorithm breakdown shown
```

### Test 4: Create Profile & Dashboard
```
1. Fill all required fields
2. Upload certificate
3. Click "✓ Create Profile & Go to Dashboard"
4. ✓ Profile saves automatically
5. ✓ Immediately redirected to contractor dashboard
6. ✓ Profile data visible in dashboard
```

### Test 5: Verification Results Display
```
1. Complete onboarding with certificate
2. Go to /contractor/go-live-success
3. ✓ Verification status displays correctly
4. ✓ Countdown timer (if not approved)
5. ✓ Document information shown
```

### Test 6: Admin Verification Interface
```
1. Navigate to /admin/contractor-verification
2. ✓ List of pending contractors shown
3. ✓ Search and filter working
4. Click "Details" on a contractor
5. ✓ Certificate preview available
6. ✓ Can download documents
7. ✓ Can approve/reject with notes
```

---

## 🔍 Verification Scenarios

### High Confidence (90%+)
```
Contractor uploads:
- Clear professional certificate
- Matching resume
- Valid license number

Result:
✓ Trust Score: 92%
✓ Auto-approved immediately
✓ Go-live date set to NOW + 12 hours
✓ Contractor sees dashboard immediately with "Create Profile" button
```

### Medium Confidence (75-89%)
```
Contractor uploads:
- Readable certificate, slightly blurry
- Matching resume
- Valid license

Result:
⚠ Trust Score: 82%
⚠ Queued for quick admin review
⚠ Typically approved within 3-5 minutes
✓ Contractor can still create profile and see dashboard
```

### Low Confidence (<60%)
```
Contractor uploads:
- Unclear or low-quality image
- Resume information doesn't match
- License format unclear

Result:
🔴 Trust Score: 45%
🔴 Flagged for extended review
🔴 Admin may request:
  - Clearer image
  - Verification from state database
  - Additional documentation
```

---

## 📊 Monitoring & Metrics

### Key Metrics to Track

```
Dashboard Metrics:
- Pending Contractors: __
- Average Trust Score: __
- Auto-Approval Rate: __
- Manual Review Rate: __
- Average Verification Time: __
```

**SQL to Get Metrics:**
```sql
-- Pending contractors count
SELECT COUNT(*) FROM contractor_profiles 
WHERE verification_status = 'pending';

-- Average trust score
SELECT AVG(certificate_verification_score) 
FROM contractor_profiles 
WHERE certificate_verification_score IS NOT NULL;

-- Auto-approved count
SELECT COUNT(*) FROM contractor_profiles 
WHERE auto_verified = TRUE;
```

---

## ⚠️ Troubleshooting

### Issue: Claude API Key Not Working
```
Error: "Invalid API key"
Solution:
1. Go to https://console.anthropic.com
2. Verify API key is correct
3. Check it doesn't have leading/trailing spaces
4. Restart backend server
```

### Issue: Certificate Verification Returns 0%
```
Solutions:
1. Ensure image is clear and readable
2. Verify file size < 10MB
3. Try different image format (JPG/PNG)
4. Check Anthropic API quota not exceeded
```

### Issue: Auto-Save Not Working
```
Solutions:
1. Check browser console for errors
2. Verify endpoint /api/contractors/profile-basic is responding
3. Check backend server is running
4. Clear browser cache and retry
```

### Issue: "Create Profile" Button Not Redirecting
```
Solutions:
1. Check browser console for redirect errors
2. Verify /contractor-dashboard route exists
3. Check contractor profile saved successfully
4. Verify user authentication is valid
```

### Issue: Database Migration Failed
```
Solutions:
1. Check Supabase connection is active
2. Verify SQL script syntax is correct
3. Try running script line-by-line
4. Check for existing column conflicts:
   SELECT column_name FROM information_schema.columns 
   WHERE table_name = 'contractor_profiles';
```

---

## 🎯 Performance Optimization

### For High Load
```
Add caching:
- Cache supported trades list (rarely changes)
- Cache algorithm results for 1 hour
- Use Redis for trust score caching

Add queuing:
- Queue certificate verification jobs
- Process in batches during off-peak hours
- Use Bull queue library
```

### Database Optimization
```sql
-- Add additional indexes for performance
CREATE INDEX idx_contractor_profiles_verification_score 
ON contractor_profiles(certificate_verification_score DESC);

CREATE INDEX idx_contractor_profiles_auto_verified 
ON contractor_profiles(auto_verified) 
WHERE auto_verified = TRUE;
```

---

## 📝 Next Steps

### Immediate (Today)
- [ ] Apply database migration in Supabase
- [ ] Add ANTHROPIC_API_KEY to .env
- [ ] Install @anthropic-ai/sdk package
- [ ] Test certificate upload functionality

### Short Term (This Week)
- [ ] Run full testing checklist (Test 1-6)
- [ ] Verify all verification scenarios
- [ ] Load test with sample certificates
- [ ] Train admin on verification interface

### Medium Term (This Month)
- [ ] Monitor auto-approval rate
- [ ] Gather contractor feedback
- [ ] Optimize verification algorithms
- [ ] Add metrics dashboard

### Long Term (This Quarter)
- [ ] Integrate state license database API
- [ ] Add phone verification option
- [ ] Implement video verification
- [ ] Historical license tracking

---

## 🎉 Success Criteria

**System is production-ready when:**
- ✓ All 6 tests pass without errors
- ✓ Certificate uploads process instantly (<5 seconds)
- ✓ Trust scores accurately reflect certificate quality
- ✓ Auto-approval works for 90%+ scores
- ✓ "Create Profile" redirects to dashboard immediately
- ✓ Admin interface shows all contractors
- ✓ Manual approval/rejection flows work
- ✓ Database migrations applied successfully
- ✓ No console errors in frontend/backend
- ✓ All endpoints respond correctly

---

## 📞 Support

**If you encounter issues:**

1. **Check Logs:**
   - Backend: `npm run dev` output
   - Frontend: Browser console (F12)
   - Supabase: Dashboard → Logs

2. **Verify Setup:**
   - Database migration applied? YES / NO
   - Environment variables set? YES / NO
   - Dependencies installed? YES / NO
   - Services running? YES / NO

3. **Test Endpoint Directly:**
   ```bash
   curl -X GET http://localhost:3000/api/contractors/supported-trades
   ```

4. **Check Database:**
   ```sql
   SELECT * FROM contractor_profiles LIMIT 1;
   -- Should show new columns
   ```

---

**Deployment Time Estimate: 30 minutes**  
**Testing Time Estimate: 1 hour**  
**Total Implementation: ~1.5 hours**

**Last Updated:** February 13, 2026
