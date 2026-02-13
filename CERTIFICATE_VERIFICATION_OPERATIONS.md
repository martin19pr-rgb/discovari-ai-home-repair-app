# 🔧 Certificate Verification - Operations & Troubleshooting Guide

## 📊 System Monitoring Dashboard

### Key Metrics to Track

#### Real-Time Metrics
```
✓ Current Pending Contractors: __/__
✓ Average Verification Time: __ seconds
✓ Current API Response Time: __ ms
✓ Database Connection Status: ACTIVE / INACTIVE
✓ Claude API Status: AVAILABLE / RATE_LIMITED
✓ Last Verification: __ minutes ago
```

#### Cumulative Metrics
```
Today's Verifications: __ / __
This Week's Verifications: __ / __
Auto-Approval Rate: __%
Manual Review Rate: __%
Rejection Rate: __%
Average Trust Score: __
```

### SQL Queries for Monitoring

**Total Contractors & Status Distribution:**
```sql
SELECT 
  verification_status,
  COUNT(*) as count,
  ROUND(AVG(certificate_verification_score), 1) as avg_trust_score
FROM contractor_profiles
WHERE certificate_verified_at IS NOT NULL
GROUP BY verification_status
ORDER BY count DESC;
```

**Verification Timeline (Last 24 Hours):**
```sql
SELECT 
  DATE_TRUNC('hour', certificate_verified_at) as hour,
  COUNT(*) as verifications,
  ROUND(AVG(certificate_verification_score), 1) as avg_score,
  COUNT(CASE WHEN auto_verified = TRUE THEN 1 END) as auto_approved
FROM contractor_profiles
WHERE certificate_verified_at > NOW() - INTERVAL '24 hours'
GROUP BY DATE_TRUNC('hour', certificate_verified_at)
ORDER BY hour DESC;
```

**Trust Score Distribution:**
```sql
SELECT 
  CASE 
    WHEN certificate_verification_score >= 90 THEN 'Excellent (90-100)'
    WHEN certificate_verification_score >= 75 THEN 'Good (75-89)'
    WHEN certificate_verification_score >= 60 THEN 'Acceptable (60-74)'
    WHEN certificate_verification_score >= 40 THEN 'Needs Review (40-59)'
    ELSE 'Suspicious (<40)'
  END as score_bracket,
  COUNT(*) as count
FROM contractor_profiles
WHERE certificate_verification_score IS NOT NULL
GROUP BY score_bracket
ORDER BY certificate_verification_score DESC;
```

**Contractors Pending Manual Review:**
```sql
SELECT 
  id,
  business_name,
  email,
  certificate_verification_score,
  certificate_verified_at,
  EXTRACT(HOUR FROM NOW() - certificate_verified_at) as hours_pending
FROM contractor_profiles
WHERE verification_status = 'pending_review'
  AND certificate_verification_score BETWEEN 60 AND 89
ORDER BY certificate_verified_at ASC
LIMIT 20;
```

**Algorithm Performance Analysis:**
```sql
SELECT 
  (algorithm_data -> 'ocrExtraction' -> 'confidence')::numeric as ocr_confidence,
  (algorithm_data -> 'rapidLicenseValidation' -> 'confidence')::numeric as license_confidence,
  (algorithm_data -> 'resumeComparison' -> 'confidence')::numeric as resume_confidence,
  certificate_verification_score as final_score,
  COUNT(*) as count
FROM contractor_profiles
WHERE algorithm_data IS NOT NULL
GROUP BY 
  (algorithm_data -> 'ocrExtraction' -> 'confidence')::numeric,
  (algorithm_data -> 'rapidLicenseValidation' -> 'confidence')::numeric,
  (algorithm_data -> 'resumeComparison' -> 'confidence')::numeric,
  certificate_verification_score
ORDER BY count DESC
LIMIT 20;
```

**Auto-Approval Success Rate:**
```sql
SELECT 
  COUNT(CASE WHEN auto_verified = TRUE THEN 1 END)::float / 
  COUNT(*) * 100 as auto_approval_percentage,
  COUNT(CASE WHEN auto_verified = TRUE THEN 1 END) as auto_approved,
  COUNT(CASE WHEN auto_verified = FALSE THEN 1 END) as manual_reviewed
FROM contractor_profiles
WHERE certificate_verified_at IS NOT NULL
  AND created_at > NOW() - INTERVAL '7 days';
```

---

## 🚨 Common Issues & Solutions

### Issue 1: Certificate Verification Returns 0% Trust Score

**Symptoms:**
```
User uploads certificate → Trust score: 0%
All algorithms returning 0 confidence
```

**Root Causes & Solutions:**

```
1. OCR FAILURE
   - Problem: Claude Vision API can't read certificate
   - Solution:
     * Check image quality (try clearer image)
     * Verify file format (JPG/PNG work best)
     * Check file size (<10MB)
     * Test with different certificate image
   - Test: Upload test_certificate.jpg, check API response
   
2. INVALID API KEY
   - Problem: ANTHROPIC_API_KEY not set or incorrect
   - Symptoms: 401 error from Claude API
   - Solution:
     * Go to https://console.anthropic.com
     * Generate new API key
     * Update .env file
     * Restart backend server
   - Verification: curl https://api.anthropic.com/messages -H "x-api-key: $ANTHROPIC_API_KEY"
   
3. RATE LIMITING
   - Problem: Too many verification requests
   - Solution:
     * Check request rate (should be <10/min per user)
     * Wait 1-2 minutes before retrying
     * Contact Anthropic for higher quota
   - Status: Check Claude dashboard for usage
   
4. MALFORMED CERTIFICATE
   - Problem: Document is not a valid certificate
   - Solution:
     * Verify it's a real certificate (not random image)
     * Check all required fields are visible
     * Try cropping to just certificate area
   - Debug: Check OCR extraction output for text content
```

**Diagnostic Script:**
```bash
# Test Claude API directly
curl https://api.anthropic.com/v1/messages \
  -H "x-api-key: $ANTHROPIC_API_KEY" \
  -H "content-type: application/json" \
  -d '{
    "model": "claude-3-5-sonnet-20241022",
    "max_tokens": 100,
    "messages": [
      {
        "role": "user",
        "content": "List the first 10 US states"
      }
    ]
  }'

# If 200 response, API key is valid
# If 401 error, API key is invalid
```

---

### Issue 2: "Auto-Saved" Message Not Appearing

**Symptoms:**
```
Form fields fill correctly, but no "✓ Auto-saved at HH:MM" message
```

**Root Causes & Solutions:**

```
1. BACKEND ENDPOINT NOT RESPONDING
   - Check if /api/contractors/profile-basic endpoint exists
   - Verify backend server is running: npm run dev
   - Check backend logs for errors
   - Solution: Restart backend server
   
2. AUTHENTICATION TOKEN EXPIRED
   - Auto-save requires valid auth token
   - Check browser console for 401 errors
   - Solution: User needs to login again
   - Test: Check localStorage for 'token' value
   
3. NETWORK CONNECTIVITY
   - Check if frontend can reach backend
   - Look in Network tab (F12) for failed requests
   - Solution: 
     * Check both frontend and backend running
     * Verify backend port (default 3000)
     * Check CORS settings
   
4. DATABASE CONNECTION FAILED
   - Supabase connection might be down
   - Check Supabase dashboard status
   - Solution: Verify Supabase credentials in env
```

**Debug Checklist:**
- [ ] Backend running? Check terminal output
- [ ] API returning 200? Check Network tab (F12)
- [ ] Auth token valid? Check localStorage.getItem('token')
- [ ] Database responding? Run test query in Supabase
- [ ] Error in console? F12 → Console tab

---

### Issue 3: "Create Profile & Go to Dashboard" Button Not Working

**Symptoms:**
```
Click button → Nothing happens
OR
Click button → Error message appears
OR
Click button → Stays on current page
```

**Root Causes & Solutions:**

```
1. MISSING REQUIRED FIELDS
   - Error: "Please fill all required fields"
   - Solution:
     * Check all marked fields (*)
     * Verify email is valid format
     * Verify phone has country code
   - Test: Fill out all fields completely before clicking
   
2. PROFILE CREATION ENDPOINT ISSUE
   - Error: Network error or 500 response
   - Solution:
     * Check /api/contractors endpoint exists
     * Verify backend running
     * Check database connection
   - Test: curl -X POST http://localhost:3000/api/contractors
   
3. DASHBOARD ROUTE NOT FOUND
   - Symptom: Button clicks but doesn't navigate
   - Error: Page stays same or shows 404
   - Solution:
     * Verify /contractor-dashboard route exists in frontend
     * Check React Router configuration
     * Clear browser cache
   - Test: Manually navigate to /contractor-dashboard
   
4. SESSION/AUTH ISSUE
   - Error: Redirected back to login
   - Solution:
     * User needs to be authenticated first
     * Check session token is valid
     * Login and try again
   - Test: console.log(localStorage.getItem('token'))
```

**Verification Steps:**
```
1. Are all form fields filled? YES / NO
2. Is backend running? YES / NO
3. Can you access dashboard manually (/contractor-dashboard)? YES / NO
4. Is auth token valid? YES / NO
5. Check browser console (F12) for errors: ____________
```

---

### Issue 4: Database Migration Didn't Apply

**Symptoms:**
```
Script executed in Supabase SQL Editor
But new columns don't appear
```

**Root Causes & Solutions:**

```
1. SYNTAX ERROR IN SQL SCRIPT
   - Solution:
     * Copy entire script from contractor_verification_schema.sql
     * Paste into SQL Editor
     * Check for red error lines
     * Execute line by line to find issue
   
2. PARTIAL EXECUTION
   - Solution:
     * Check which part failed
     * Execute remaining parts separately
     * Verify all 4 new columns exist:
       SELECT column_name FROM information_schema.columns
       WHERE table_name = 'contractor_profiles'
       AND column_name IN ('certificate_verification_score', 
                           'certificate_verified_at', 
                           'auto_verified',
                           'certificate_verification_algorithm_data');
   
3. COLUMN ALREADY EXISTS
   - Error: "Column already exists"
   - Solution:
     * Check if column exists from previous attempt
     * Either drop and recreate, or skip that line
   - Verification:
     SELECT column_name FROM information_schema.columns
     WHERE table_name = 'contractor_profiles';
   
4. INSUFFICIENT PERMISSIONS
   - Error: "Permission denied for..."
   - Solution:
     * Switch to authenticated account with admin rights
     * In Supabase: Project Settings → Database → Users
     * Verified correct user account is selected
```

**Complete Recovery Process:**
```sql
-- Step 1: Check existing columns
SELECT column_name FROM information_schema.columns 
WHERE table_name = 'contractor_profiles'
ORDER BY column_name;

-- Step 2: If new columns don't exist, add them
ALTER TABLE contractor_profiles
ADD COLUMN IF NOT EXISTS certificate_verification_score INT,
ADD COLUMN IF NOT EXISTS certificate_verification_algorithm_data JSONB,
ADD COLUMN IF NOT EXISTS certificate_verified_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS auto_verified BOOLEAN DEFAULT FALSE;

-- Step 3: Create indexes
CREATE INDEX IF NOT EXISTS idx_contractor_profiles_verification_score 
ON contractor_profiles(certificate_verification_score DESC);

CREATE INDEX IF NOT EXISTS idx_contractor_profiles_verified_at 
ON contractor_profiles(certificate_verified_at DESC);

-- Step 4: Verify columns exist
SELECT column_name, data_type FROM information_schema.columns 
WHERE table_name = 'contractor_profiles' 
AND column_name IN ('certificate_verification_score', 'auto_verified');
-- Should return 4 rows
```

---

### Issue 5: API Response Time > 8 Seconds

**Symptoms:**
```
Verification takes >8 seconds instead of 2-4 seconds
```

**Root Causes & Solutions:**

```
1. CLAUDE API UNDER HEAVY LOAD
   - Check Anthropic status page: status.anthropic.com
   - Typical latency: 1-3 seconds
   - Solution: Wait a few minutes, rate-limiting might be active
   
2. SLOW NETWORK CONNECTION
   - Test: Time the API response manually
   - curl -w "Time: %{time_total}s" http://localhost:3000/api/contractors/supported-trades
   - Should be <100ms for local
   
3. LARGE CERTIFICATE FILE
   - Symptoms: Takes longer with larger images
   - Solution:
     * Compress certificate image before upload
     * Recommended size: 1-5MB
     * Format: JPG or PNG
   
4. DATABASE BOTTLENECK
   - Problem: Slow database writes
   - Solution:
     * Check Supabase connection pool
     * Add indexes (already in migration)
     * Check for long-running queries
   - Query: EXPLAIN ANALYZE on slow queries
   
5. BACKEND MEMORY PRESSURE
   - Check: top or Activity Monitor
   - Solution: Restart backend server
   - Monitor: ps aux | grep node
```

**Performance Optimization:**
```bash
# Monitor request times
curl -w "\nTotal: %{time_total}s\nConnect: %{time_connect}s\nProcessing: %{time_starttransfer}s\n" \
  -X POST http://localhost:3000/api/contractors/verify-certificate-quick \
  -F "certificate=@certificate.jpg" \
  -F "userId=test" \
  -F "tradeType=electrician"
```

---

### Issue 6: High Rejection Rate (>30%)

**Symptoms:**
```
Many contractors getting <60% trust scores
Manual review queue growing
```

**Root Causes & Solutions:**

```
1. ALGORITHM MISCALIBRATION
   - Problem: Weights might be too strict
   - Current: OCR 60%, License 25%, Resume 15%
   - Solution:
     * Analyze failed certificates
     * Adjust weights if pattern found
     * Run historical analysis
   
2. QUALITY OF UPLOADED CERTIFICATES
   - Problem: Contractors uploading poor-quality images
   - Solution:
     * Add upload guidance (lighting, angle, etc.)
     * Implement image preview
     * Suggest retake if too blurry
     * Add file size warning
   
3. TRADE TYPE MISCLASSIFICATION
   - Problem: License doesn't match claimed trade
   - Solution:
     * Verify trade type options are correct
     * Check trade database patterns
     * Add validation before submission
   
4. EXPIRED CERTIFICATES
   - Problem: Contractors uploading expired licenses
   - Solution:
     * Add expiry date check
     * Show warning if expiring soon
     * Flag expired certificates as rejectable
```

**Analysis Query:**
```sql
-- Find common rejection patterns
SELECT 
  (algorithm_data -> 'ocrExtraction' -> 'flags') as ocr_flags,
  COUNT(*) as count
FROM contractor_profiles
WHERE certificate_verification_score < 60
GROUP BY (algorithm_data -> 'ocrExtraction' -> 'flags')
ORDER BY count DESC;

-- Check trade type mismatches
SELECT 
  trade_type,
  ROUND(AVG(certificate_verification_score), 1) as avg_score,
  COUNT(*) as count
FROM contractor_profiles
WHERE certificate_verification_score IS NOT NULL
GROUP BY trade_type
ORDER BY avg_score ASC;
```

---

## 🔍 Performance Optimization

### Database Queries

**Current Indexes:**
```sql
-- Check all indexes
SELECT indexname FROM pg_indexes 
WHERE tablename = 'contractor_profiles'
ORDER BY indexname;

-- Should see these indexes:
-- - idx_contractor_profiles_user_id
-- - idx_contractor_profiles_verification_status
-- - idx_contractor_profiles_verification_score
-- - idx_contractor_profiles_verified_at
```

**Add Cache for Repeated Queries:**
```javascript
// backend/services/caching.ts (suggested)
const cache = new Map();

function cacheKey(userId) {
  return `contractor_${userId}`;
}

async function getContractorWithCache(userId) {
  const cached = cache.get(cacheKey(userId));
  if (cached && Date.now() - cached.timestamp < 60000) {
    return cached.data;
  }
  
  const data = await db.query('SELECT * FROM contractor_profiles WHERE id = ?', userId);
  cache.set(cacheKey(userId), { data, timestamp: Date.now() });
  
  return data;
}
```

**Connection Pool Optimization:**
```bash
# In backend/.env
DATABASE_POOL_SIZE=10          # connections in pool
DATABASE_POOL_TIMEOUT=30000    # ms to timeout
DATABASE_QUERY_TIMEOUT=15000   # ms for query
```

---

## 📈 Scaling Considerations

### Traffic Projections

```
Current Capacity: ~100 verifications/day
At 10 req/s rate limit per user

Growth Scenarios:
- 10x growth: 1,000/day → Likely OK (depends on Claude API quota)
- 100x growth: 10,000/day → Need rate limiting & queuing
- 1000x growth: 100,000/day → Need distributed system
```

### Optimization Points

**For 10x Growth:**
1. Add Redis caching for trade types (rarely changes)
2. Implement request queuing (Bull or similar)
3. Add synthetic monitoring

**For 100x Growth:**
1. Containerize backend (Docker)
2. Load balance across multiple instances
3. Queue long-running verifications
4. Use CDN for static assets

**For 1000x Growth:**
1. Microservices (separate verification service)
2. Kafka/RabbitMQ for async processing
3. Dedicated Claude API account with high quota
4. Distributed database replicas

---

## 🔐 Security Checklist

### Regular Audits

```
Weekly:
- [ ] Review failed login attempts
- [ ] Check for unusual verification patterns
- [ ] Audit admin actions
- [ ] Verify no unauthorized API access

Monthly:
- [ ] Rotate API keys
- [ ] Review database access logs
- [ ] Check for suspicious certificates
- [ ] Update dependencies

Quarterly:
- [ ] Security scan codebase
- [ ] Penetration test API
- [ ] Review authentication flow
- [ ] Update security policies
```

### Compliance Checks

```
Data Privacy:
- [ ] GDPR compliance (if EU contractors)
- [ ] PII handling (SSN, DOB encryption)
- [ ] Data retention policies
- [ ] Right to deletion implemented

Industry Standards:
- [ ] License verification matches state requirements
- [ ] Fraud detection documented
- [ ] Audit trail maintained
- [ ] Background check logs stored
```

---

## 📋 Maintenance Schedule

### Daily Tasks
- [ ] Monitor error logs
- [ ] Check API response times
- [ ] Review pending contractor queue
- [ ] High trust score verifications

### Weekly Tasks
- [ ] Run performance metrics gathering
- [ ] Review failed verification patterns
- [ ] Backup database
- [ ] Update monitoring dashboard

### Monthly Tasks
- [ ] Update Claude API key rotation schedule
- [ ] Review and archive logs
- [ ] Performance optimization review
- [ ] Contractor feedback analysis

### Quarterly Tasks
- [ ] Algorithm accuracy analysis
- [ ] Trade database update (new trades add)
- [ ] Security audit
- [ ] Disaster recovery drill

---

## 📞 Escalation Procedure

### If Verification Failing for All Users

1. **Check Claude API Status**
   - Go to status.anthropic.com
   - If RED: Wait for fix or contact Anthropic support

2. **Verify API Key**
   ```bash
   curl -I https://api.anthropic.com \
     -H "x-api-key: $ANTHROPIC_API_KEY"
   ```

3. **Check Backend Logs**
   ```bash
   tail -f backend/logs/error.log
   ```

4. **Fallback: Disable Instant Verification**
   - Set `/api/contractors/verify-certificate-quick` to return hardcoded score
   - Manual admin review only until fixed

---

## 💾 Backup & Recovery

### Daily Backups
```bash
# Backup database
pg_dump production_db > backup_$(date +%Y%m%d).sql

# Backup cloud storage (certificates)
aws s3 sync s3://contractor-certs ./backups --region us-east-1
```

### Recovery Process
```bash
# Restore from backup
psql production_db < backup_20260213.sql

# Restore cloud storage
aws s3 sync ./backups s3://contractor-certs --region us-east-1
```

---

**Last Updated:** February 13, 2026  
**Maintained By:** Development Team  
**Next Review:** February 20, 2026
