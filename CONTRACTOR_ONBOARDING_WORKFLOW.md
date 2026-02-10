# **Contractor Post-Signup Complete Workflow**

## **Overview**

After a contractor signs up or selects "I'm a Contractor" on the app, they enter a guided onboarding flow with 5 critical steps before they can go LIVE and receive bookings.

---

## **STEP-BY-STEP WORKFLOW**

### **STEP 1: Profile Information Setup**

**Page**: `/contractor-profile-setup`  
**What happens**:

- User fills in personal details
- Fields: Full Name, Age, Phone Number, Email, Years of Experience, Bio
- Validation: All fields required, age must be 18+, experience years valid range

**UI/UX**:

- Form with input fields and validation
- Progress indicator showing "Step 1/5"
- "Next" button at bottom (enabled only when all fields valid)
- Option to save as draft

**Button Click Behavior - "Next" Button**:

1. Validates all fields on frontend
2. Sends POST request to `/api/contractors/profile` with data
3. Stores profile in Supabase `contractors` table
4. Updates user metadata: `profileStep: 1`
5. Navigates to Step 2 automatically
6. Shows success toast: "Profile saved! Let's verify your qualifications."

**Behind the Scenes**:

- Backend stores in: `contractors.profile_info` JSON column
- Clerk user metadata updated with `profileStep: 1`
- Timestamp recorded for verification tracking

---

### **STEP 2: Qualification Upload & Verification**

**Page**: `/contractor-qualifications`  
**What happens**:

- Contractor uploads qualification documents (PDF, images)
- Documents include: Trade license, certifications, insurance documents
- Admin can verify these documents

**UI/UX**:

- Drag-and-drop file upload area
- Shows file preview (thumbnails for images, file icons for PDFs)
- Multiple file support (can upload 1-5 documents)
- Document type selector (dropdown)
- Progress indicator showing "Step 2/5"

**Button Click Behavior - "Upload Documents" Button**:

1. Validates file size (max 5MB each)
2. Validates file type (PDF, JPG, PNG only)
3. Creates FormData with files
4. Sends POST to `/api/contractors/qualifications` (multipart/form-data)
5. Backend returns `qualificationId` and upload status
6. Frontend shows "✓ Documents uploaded"
7. Shows "Continue" button
8. Updates user metadata: `profileStep: 2`, `qualificationStatus: pending`
9. Navigates to Step 3

**Behind the Scenes**:

- Files uploaded to Supabase Storage in `contractor-qualifications/{contractorId}/{uuid}`
- Database record created: `id`, `contractor_id`, `document_url`, `document_type`, `verified: false`, `verified_at: null`
- Admin queue for verification created automatically
- Email notification sent to admin: "New qualification submission from [Name]"

---

### **STEP 3: Contractor Type Selection**

**Page**: `/contractor-type-selection`  
**What happens**:

- Contractor selects their specialization/trade type
- Can select multiple types
- Examples: Plumber, Electrician, Carpenter, Mason, Painter, etc.

**UI/UX**:

- Grid of contractor type cards with icons
- Each card has name, icon, description, and checkbox
- Can select 1-5 types
- Progress indicator showing "Step 3/5"

**Button Click Behavior - "Confirm Selection" Button**:

1. Validates at least 1 type selected
2. Sends POST to `/api/contractors/specializations` with array of type IDs
3. Backend updates contractor record
4. Frontend shows check animations for selected types
5. Shows loading state: "Saving your specializations..."
6. Updates user metadata: `profileStep: 3`, `specializations: [...]`
7. Automatically navigates to Step 4 after 1 second
8. Shows toast: "Great! Now let's get your professional photo."

**Behind the Scenes**:

- Data stored in: `contractors.specializations` JSON array
- Each type links to `contractor_types` table
- Previous steps can't be skipped or modified easily

---

### **STEP 4: Professional Headshot Upload**

**Page**: `/contractor-headshot-upload`  
**What happens**:

- Contractor uploads a professional profile photo
- Photo is cropped to headshot (square)
- Verified for quality & appropriateness

**UI/UX**:

- Camera icon option to take photo or upload from device
- Real-time image preview
- Crop tool (built-in image cropper component)
- Brightness/contrast adjustments available
- Progress indicator showing "Step 4/5"

**Button Click Behavior - "Use This Photo" Button**:

1. Validates image dimensions (min 200x200px)
2. Converts to JPEG, compresses
3. Sends POST to `/api/contractors/headshot` (multipart/form-data)
4. Backend stores in Supabase Storage
5. Creates preview URL
6. Shows full-page loading animation: "Processing your photo..."
7. Validates face detection (optional - AI check if available)
8. Updates user metadata: `profileStep: 4`, `headshotUrl: [url]`
9. Navigates to Step 5: "Almost there! Let's set up payments."
10. Toast: "Photo uploaded! One more step to go live."

**Behind the Scenes**:

- File stored at: `contractor-headshots/{contractorId}/{uuid}.jpg`
- Makes public via Supabase auth rules
- Database record: `contractors.headshot_url`
- Stores timestamp: `headshot_uploaded_at`

---

### **STEP 5: Banking & Payment Details**

**Page**: `/contractor-payment-setup`  
**What happens**:

- Contractor provides banking details for payment payouts
- Details include: Bank name, Account holder name, Account number, Routing number, etc.
- Data encrypted before storage

**UI/UX**:

- Form with bank details fields
- Shows which fields are required
- Validation as user types
- Progress indicator showing "Step 5/5 - Final Step!"
- "Verify" button at bottom

**Button Click Behavior - "Verify and Go Live" Button**:

1. Client-side validation of all fields
2. Shows warning: "Please verify all details are correct"
3. User must tick "I confirm these details are correct" checkbox
4. Sends POST to `/api/contractors/payment-setup` (with encryption)
5. Backend:
   - Validates account number format
   - Encrypts sensitive data using crypto
   - Stores in `contractors.payment_details` (encrypted)
   - Creates record in `contractors_payments_verified`
6. Responds with status "verified"
7. Frontend shows loading animation: "Setting you up as live contractor..."
8. Updates user metadata: `profileStep: 5`, `status: active`, `goLiveDate: now()`
9. Clears all step indicators
10. Shows full-screen success modal with celebration graphics
11. Modal shows:
    - ✅ "Congratulations! You're Live!"
    - "You can now receive bookings and appointments"
    - "Your profile is visible to homeowners"
    - "Go to Dashboard" button
12. Navigates to `/contractor-dashboard` after 3 seconds or on button click

**Behind the Scenes**:

- Payment details encrypted with AES-256
- Stored separately from unencrypted profile
- Admin can verify before payouts
- Real-time Supabase trigger: contractor status → "active"
- Webhook sent to payment processor (Stripe, etc.)
- Email sent to contractor: "You're now live! Start receiving bookings."
- Push notification: "Your profile is now visible to homeowners"
- Contractor appears in active contractor list for homeowners

---

## **SKIP OPTIONS & PROGRESS TRACKING**

### **Can Contractor Skip Steps?**

- **Step 1 (Profile)**: ❌ NO - mandatory to start
- **Step 2 (Qualifications)**: ❌ NO - required for verification
- **Step 3 (Specializations)**: ❌ NO - required for job matching
- **Step 4 (Headshot)**: ⚠️ OPTIONAL - can use placeholder but profile incomplete
- **Step 5 (Payment)**: ❌ NO - required to receive payments

### **Progress Saved?**

- User can close browser at any step
- Reopens app → sees "Resume Setup" prompt
- Clicking → jumps back to where they left off
- Button: "Continue from Step X" or "Complete Your Profile"

---

## **CONTRACTOR DASHBOARD AFTER GOING LIVE**

**Page**: `/contractor-dashboard`  
**Sections**:

1. **Live Status Indicator**: Green badge "🟢 LIVE & RECEIVING BOOKINGS"
2. **Ongoing Bookings**: List of active jobs
3. **Pending Appointments**: Upcoming scheduled work
4. **Earning Stats**: Total earned this week/month
5. **Customer Ratings**: Average rating and recent reviews
6. **Action Buttons**:
   - View Profile
   - Edit Specializations
   - View bookings history
   - Manage availability
   - Withdraw earnings

---

## **API ENDPOINTS TO IMPLEMENT**

```
POST /api/contractors/profile
- Body: { fullName, age, phone, email, yearsExperience, bio }
- Returns: { contractorId, profileStep: 1 }

POST /api/contractors/qualifications (multipart/form-data)
- Body: files, documentType
- Returns: { qualificationId, status: "pending" }

POST /api/contractors/specializations
- Body: { specializationIds: [id1, id2, ...] }
- Returns: { success: true, specializations: [...] }

POST /api/contractors/headshot (multipart/form-data)
- Body: { image file }
- Returns: { headshotUrl, success: true }

POST /api/contractors/payment-setup
- Body: { bankName, accountHolder, accountNumber, routingNumber } (encrypted)
- Returns: { status: "verified", contractorStatus: "active" }

GET /api/contractors/profile/{contractorId}
- Returns: { profile data, currentStep, completionPercentage }
```

---

## **VERIFICATION FLOW** (Admin Side)

1. **Step 2 Verification** (Qualifications):
   - Admin reviews uploaded documents
   - Clicks "Approve" or "Request Revision"
   - If approved: `qualificationStatus: verified`
   - Database: `qualifications.verified_at = now()`
   - Sends email to contractor with approval

2. **Step 5 Verification** (Payment):
   - Automated check: valid account format
   - Manual review available for flagged accounts
   - Approves only when ready for payouts

---

## **USER FLOW VISUALIZATION**

```
Sign Up as Contractor
        ↓
Select "I'm a Contractor"
        ↓
📋 Step 1: Profile Setup → Save
        ↓
📄 Step 2: Upload Qualifications → (PENDING ADMIN VERIFICATION)
        ↓
🏷️ Step 3: Select Trade Types → Confirm
        ↓
📸 Step 4: Upload Headshot → Crop & Save
        ↓
💳 Step 5: Banking Details → Verify
        ↓
✅ GO LIVE!
        ↓
🟢 Contractor Dashboard (Receiving Bookings)
        ↓
📱  Homeowners see your profile
💼 Receive job offers
💰 Track earnings
⭐ Get ratings
```

---

## **ERROR HANDLING & EDGE CASES**

| Scenario                         | What Happens                                 |
| -------------------------------- | -------------------------------------------- |
| Network fails during upload      | Retry button shown, data saved locally       |
| User closes browser mid-step     | Resume popup on login                        |
| File upload exceeds size limit   | Error toast + file size requirement shown    |
| Admin rejects qualifications     | Email sent, Step 2 reopens for resubmission  |
| Duplicate bank account           | Warning shown + manual verification required |
| Contractor wants to edit profile | Can do so from Dashboard after going live    |

---

## **POST-LAUNCH FLOW (Contractor is Live)**

Once contractor reaches "GO LIVE" step:

1. **Profile Auto-Listed**: Appears in contractor search results
2. **Real-Time Notifications**: Gets job offers via app & SMS
3. **Accept/Decline Jobs**: Can manage bookings from dashboard
4. **Track Jobs In Real-Time**: Location tracking, status updates
5. **Payment Tracking**: Earnings dashboard with withdrawal options

---

**NEXT**: Implement each page, integrate with backend, and add admin verification dashboard.
