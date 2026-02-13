# 🔌 Certificate Verification APIs - Quick Reference

## Base URL
```
http://localhost:3000/api/contractors
```

---

## 1️⃣ GET /supported-trades
**Retrieve all supported trade types**

### Request
```bash
curl http://localhost:3000/api/contractors/supported-trades
```

### Response (200 OK)
```json
{
  "success": true,
  "trades": [
    {
      "id": "electrician",
      "name": "Electrician",
      "aliases": ["Licensed Electrician", "Master Electrician"],
      "licenseFormat": "State-issued license number",
      "renewalPeriod": "3-5 years",
      "difficulty": "high"
    },
    {
      "id": "plumber",
      "name": "Plumber",
      "aliases": ["Master Plumber", "Licensed Plumber"],
      "licenseFormat": "State-issued license number",
      "renewalPeriod": "2-4 years",
      "difficulty": "high"
    },
    // ... 8 more trades
  ],
  "count": 10
}
```

### Use Case
Populate dropdown/selection list on contractor onboarding form.

---

## 2️⃣ POST /verify-certificate-quick
**Instant certificate verification combining 3 algorithms**

### Request
```bash
curl -X POST http://localhost:3000/api/contractors/verify-certificate-quick \
  -F "certificate=@/path/to/certificate.pdf" \
  -F "userId=contractor_uuid" \
  -F "tradeType=electrician" \
  -F "resumeText=Resume text content here" \
  -H "Authorization: Bearer token_here"
```

### Request Parameters
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `certificate` | File | Yes | Certificate image/PDF (max 10MB) |
| `userId` | String | Yes | Contractor's user UUID |
| `tradeType` | String | Yes | Trade type (must be from /supported-trades) |
| `resumeText` | String | No | Contractor's resume text (improves accuracy) |

### Response (200 OK)
```json
{
  "success": true,
  "trustScore": 87,
  "verificationId": "ver_abc123xyz",
  "timestamp": "2026-02-13T10:30:00Z",
  "algorithms": {
    "ocrExtraction": {
      "name": "OCR Certificate Analysis",
      "weight": 0.6,
      "confidence": 92,
      "duration": "2.3s",
      "certificateData": {
        "type": "professional_license",
        "licenseNumber": "EL-123456",
        "issueDate": "2022-01-15",
        "expiryDate": "2025-01-15",
        "holderName": "John Smith",
        "status": "active",
        "issuingBody": "State Board"
      },
      "flags": ["expiring_within_1year"]
    },
    "rapidLicenseValidation": {
      "name": "License Format Validation",
      "weight": 0.25,
      "confidence": 88,
      "duration": "0.4s",
      "validationResults": {
        "isValid": true,
        "timeToVerify": "3-5 minutes",
        "trustScore": 88,
        "flags": ["unusual_renewal_period"],
        "riskLevel": "low"
      }
    },
    "resumeComparison": {
      "name": "Resume Certificate Matching",
      "weight": 0.15,
      "confidence": 78,
      "duration": "1.2s",
      "comparisonResults": {
        "match": true,
        "confidence": 78,
        "matchedElements": [
          "name_matches",
          "trade_type_mentioned",
          "years_experience_aligned"
        ],
        "issues": []
      }
    }
  },
  "recommendation": "Approved - High confidence in certificate authenticity",
  "nextSteps": [
    "Profile approved for dashboard access",
    "Go-live in 12 hours (automatic)",
    "May be contacted by admin for verification"
  ],
  "algorithm_data": {
    "raw_ocr_text": "...",
    "extracted_fields": {...},
    "validation_flags": [...]
  },
  "estimatedVerificationTime": "3-5 minutes for manual review if needed"
}
```

### Response Status Codes
| Code | Meaning |
|------|---------|
| 200 | Verification successful, trust score calculated |
| 400 | Invalid input (missing field, wrong trade type, bad file) |
| 401 | Unauthorized (missing token) |
| 413 | File too large (>10MB) |
| 500 | API error (Claude API unavailable) |

### Trust Score Interpretation
```
90-100% (Green)   → Excellent
75-89%  (Blue)    → Good
60-74%  (Yellow)  → Acceptable
40-59%  (Orange)  → Needs Extended Review
0-39%   (Red)     → Suspicious / Needs Investigation
```

### Use Case
Called when contractor clicks "Verify Certificate Now" button.
Results stored in database and trigger auto-approval if score >= 90%.

---

## 3️⃣ POST /compare-documents
**Standalone document comparison (certificate vs resume)**

### Request
```bash
curl -X POST http://localhost:3000/api/contractors/compare-documents \
  -H "Content-Type: application/json" \
  -d '{
    "certificateData": {
      "holderName": "John Smith",
      "tradeType": "electrician",
      "licenseNumber": "EL-123456",
      "specializations": ["residential", "commercial"]
    },
    "resumeText": "John Smith - Licensed Electrician with 10 years experience...",
    "strictMode": false
  }'
```

### Request Parameters
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `certificateData` | Object | Yes | Extracted certificate information |
| `resumeText` | String | Yes | Plain text resume content |
| `strictMode` | Boolean | No | If true, fails on any mismatch (default: false) |

### Response (200 OK)
```json
{
  "success": true,
  "match": true,
  "confidence": 85,
  "duration": "1.2s",
  "matchedElements": [
    "name_matches",
    "trade_type_mentioned",
    "years_experience_aligned",
    "license_number_mentioned"
  ],
  "issues": [],
  "recommendation": "Resume and certificate are consistent",
  "details": {
    "nameMatch": {
      "match": true,
      "confidence": 99,
      "certificateName": "John Smith",
      "resumeName": "John Smith"
    },
    "tradeTypeMatch": {
      "match": true,
      "confidence": 95,
      "certificateTrade": "electrician",
      "resumeTrade": "Licensed Electrician"
    },
    "experienceMatch": {
      "match": true,
      "confidence": 92,
      "certificatYears": "3+ years",
      "resumeYears": "10 years experience"
    }
  }
}
```

### Use Case
Can be called independently to verify resume matches certificate (useful for profile updates).

---

## 4️⃣ POST /profile-basic
**Auto-save contractor profile data (called by frontend)**

### Request
```bash
curl -X POST http://localhost:3000/api/contractors/profile-basic \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer token_here" \
  -d '{
    "userId": "contractor_uuid",
    "firstName": "John",
    "lastName": "Smith",
    "email": "john@example.com",
    "phone": "+1234567890",
    "tradeType": "electrician",
    "yearsExperience": 10,
    "zipCode": "12345",
    "licenses": ["EL-123456"],
    "specializations": ["residential", "commercial"],
    "businessName": "Smith Electric",
    "businessPhone": "+1234567890",
    "businessAddress": "123 Main St",
    "bankingInfo": {...}
  }'
```

### Response (200 OK)
```json
{
  "success": true,
  "profileId": "prof_xyz789",
  "lastSaved": "2026-02-13T10:30:00Z",
  "message": "Profile auto-saved successfully"
}
```

### Use Case
Called automatically every 5 seconds while contractor fills onboarding form.
Prevents data loss if browser crashes or user leaves page.

---

## 5️⃣ POST /contractors (Profile Creation)
**Create contractor profile and go to dashboard**

### Request
```bash
curl -X POST http://localhost:3000/api/contractors \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer token_here" \
  -d '{
    "userId": "contractor_uuid",
    "firstName": "John",
    "lastName": "Smith",
    "email": "john@example.com",
    "phone": "+1234567890",
    "tradeType": "electrician",
    "yearsExperience": 10,
    "zipCode": "12345",
    "businessName": "Smith Electric",
    "businessPhone": "+1234567890",
    "businessAddress": "123 Main St",
    "bankingInfo": {
      "bankName": "Chase",
      "accountType": "Business Checking",
      "routingNumber": "021000021",
      "accountNumber": "****1234"
    },
    "certificateVerificationScore": 87,
    "certificateVerified": true
  }'
```

### Response (201 Created)
```json
{
  "success": true,
  "profileId": "prof_abc123",
  "contractor": {
    "id": "prof_abc123",
    "userId": "contractor_uuid",
    "firstName": "John",
    "lastName": "Smith",
    "tradeType": "electrician",
    "verificationStatus": "pending",
    "certificateVerificationScore": 87,
    "autoVerified": true,
    "createdAt": "2026-02-13T10:30:00Z"
  },
  "redirectUrl": "/contractor-dashboard"
}
```

### Use Case
Called when contractor clicks "Create Profile & Go to Dashboard" button.
Results in immediate redirect to dashboard (verification happens in background).

---

## 6️⃣ GET /verification-status/:userId
**Check verification status for a contractor**

### Request
```bash
curl http://localhost:3000/api/contractors/verification-status/contractor_uuid \
  -H "Authorization: Bearer token_here"
```

### Response (200 OK)
```json
{
  "success": true,
  "userId": "contractor_uuid",
  "verificationStatus": "approved",
  "trustScore": 92,
  "autoVerified": true,
  "verifiedAt": "2026-02-13T10:30:00Z",
  "goLiveDate": "2026-02-14T10:30:00Z",
  "countdownHours": 23,
  "countdownMinutes": 45,
  "countdownSeconds": 30,
  "documents": [
    {
      "type": "certificate",
      "filename": "electrician_license.pdf",
      "uploadedAt": "2026-02-13T10:00:00Z",
      "verificationScore": 92
    }
  ],
  "adminNotes": "License verified with state database"
}
```

### Use Case
Called on Go-Live Success page to show countdown and status updates.
Auto-refreshes every 5 seconds.

---

## 7️⃣ POST /admin/approve-contractor
**Admin endpoint to manually approve contractor**

### Request
```bash
curl -X POST http://localhost:3000/api/admin/approve-contractor \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer admin_token_here" \
  -d '{
    "contractorId": "prof_abc123",
    "approvalNotes": "Verified with state board",
    "goLiveDate": "2026-02-14T00:00:00Z"
  }'
```

### Response (200 OK)
```json
{
  "success": true,
  "contractorId": "prof_abc123",
  "newStatus": "approved",
  "approvedAt": "2026-02-13T11:00:00Z",
  "goLiveDate": "2026-02-14T00:00:00Z"
}
```

### Use Case
Admin interface to manually approve contractors after review.

---

## 8️⃣ POST /admin/reject-contractor
**Admin endpoint to reject contractor**

### Request
```bash
curl -X POST http://localhost:3000/api/admin/reject-contractor \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer admin_token_here" \
  -d '{
    "contractorId": "prof_abc123",
    "rejectionReason": "Certificate appears to be fraudulent",
    "requestAdditionalInfo": true,
    "requiredDocuments": ["state_verification", "clearer_image"]
  }'
```

### Response (200 OK)
```json
{
  "success": true,
  "contractorId": "prof_abc123",
  "newStatus": "rejected",
  "rejectedAt": "2026-02-13T11:00:00Z",
  "contractor_notified": true
}
```

### Use Case
Admin interface to reject contractors and request additional information.

---

## 📡 Authentication

### Token Format
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Get Token
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "contractor@example.com",
    "password": "password123"
  }'
```

### Refresh Token
```bash
curl -X POST http://localhost:3000/api/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{
    "refreshToken": "refresh_token_here"
  }'
```

---

## 🔒 Security Headers

All requests should include:
```
Content-Type: application/json
Authorization: Bearer {token}
X-Request-ID: unique-identifier  (optional, for tracking)
```

---

## ⚡ Rate Limiting

```
/verify-certificate-quick: 10 requests per minute per user
/profile-basic: 60 requests per minute per user
/supported-trades: 100 requests per minute (no auth)
/verification-status: 30 requests per minute per user
```

---

## 🐛 Error Responses

### 400 Bad Request
```json
{
  "success": false,
  "error": "Invalid trade type",
  "details": "tradeType must be one of: electrician, plumber, hvac..."
}
```

### 401 Unauthorized
```json
{
  "success": false,
  "error": "Unauthorized",
  "details": "Missing or invalid authentication token"
}
```

### 413 Payload Too Large
```json
{
  "success": false,
  "error": "File too large",
  "details": "Certificate file must be under 10MB (uploaded: 12.5MB)"
}
```

### 429 Too Many Requests
```json
{
  "success": false,
  "error": "Rate limit exceeded",
  "details": "Too many requests. Try again in 30 seconds"
}
```

### 500 Internal Server Error
```json
{
  "success": false,
  "error": "API error",
  "details": "Claude API is temporarily unavailable. Try again in a few minutes"
}
```

---

## 📊 Response Time Benchmarks

| Endpoint | Typical Time | Max Time |
|----------|--------------|----------|
| /supported-trades | 50ms | 100ms |
| /verify-certificate-quick | 2-4s | 8s |
| /compare-documents | 1-2s | 5s |
| /profile-basic | 200ms | 500ms |
| /contractors | 300ms | 1s |
| /verification-status | 100ms | 300ms |

---

## 🧪 Test with cURL

### Test 1: Get Supported Trades
```bash
curl -X GET http://localhost:3000/api/contractors/supported-trades
```

### Test 2: Upload Certificate (with file)
```bash
curl -X POST http://localhost:3000/api/contractors/verify-certificate-quick \
  -F "certificate=@certificate.jpg" \
  -F "userId=test_user_123" \
  -F "tradeType=electrician" \
  -H "Authorization: Bearer test_token"
```

### Test 3: Auto-save Profile
```bash
curl -X POST http://localhost:3000/api/contractors/profile-basic \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer test_token" \
  -d '{
    "userId": "test_user_123",
    "firstName": "John",
    "lastName": "Smith",
    "email": "john@example.com"
  }'
```

---

## 📝 Webhook Events (Future)

**When implemented, these events will be sent:**

```
contractor.certificate.verified
- Fired when certificate verification completes
- Data: contractorId, trustScore, verificationId

contractor.profile.created
- Fired when contractor creates profile
- Data: contractorId, tradeType, timestamp

contractor.approved
- Fired when contractor is approved
- Data: contractorId, approvalMethod (auto/manual), goLiveDate

contractor.rejected
- Fired when contractor is rejected
- Data: contractorId, rejectionReason, timestamp
```

---

**Last Updated:** February 13, 2026  
**API Version:** 1.0  
**Status:** Production Ready
