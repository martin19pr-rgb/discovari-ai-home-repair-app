# Contractor Signup & Workflow - Complete Step-by-Step Guide

## Overview

This document details the complete workflow for contractors from initial signup through going live to receive bookings and payments.

---

## PHASE 1: LANDING & SIGNUP (Routes: `/` → `/contractor-signup`)

### Step 1: Home Page - Contractor CTA Button

**Route:** `/`  
**Current State:** User sees homepage with "Get Started" button (homeowner default)

**What Needs Updating:**

- Add prominent "Join as Contractor" button on home page
- OR create signup choice page (`/signup-choice`) showing two options:
  - "I'm looking for repairs" → `/signup/homeowner`
  - "I'm a contractor" → `/contractor-signup`

**Button Click Action:**

```
HOME PAGE BUTTON: "Join as Contractor"
  ↓
  Navigate to: /contractor-signup
  Condition: Only visible to unsigned-out users
```

**Button Implementation:**

```tsx
// On home page, add near existing "Get Started" button:
<Button asChild variant="outline" size="lg">
  <Link to="/contractor-signup">Join as Contractor</Link>
</Button>
```

---

### Step 2: Contractor Signup Page

**Route:** `/contractor-signup`  
**Component:** `ContractorSignup.tsx` (ALREADY EXISTS)

**What Happens:**

1. User lands on contractor signup page
2. See value proposition:
   - "Join as a Contractor"
   - "Connect with homeowners across South Africa"
   - "Grow your business with AI-powered matching"
3. See "Get Started in 3 Steps" info:
   - Step 1: Sign up with email or phone
   - Step 2: Complete your contractor profile with specialties and certifications
   - Step 3: Start receiving job requests from homeowners

**Button Click Action:**

```
SIGNUP BUTTON: "Sign Up as Contractor"
  ↓
  Action: Opens Clerk SignUpButton modal
  ↓
  User fills in: Email/Phone + Password
  ↓
  Clerk processes signup and creates contractor user account
```

**Clerk Configuration (REQUIRED):**

```tsx
// In ClerkProvider setup in main.tsx or App.tsx root context:
<ClerkProvider
  publishableKey={CLERK_PUBLISHABLE_KEY}
  afterSignUpUrl="/profile-setup"  // CRITICAL: Redirect to profile setup
  appearance={{
    // Custom styling for Clerk modal if needed
  }}
>
```

**Post-Signup Behavior:**

- Clerk completes authentication
- User is now `isSignedIn === true`
- Automatic redirect to `/profile-setup` (via afterSignUpUrl)
- If user manually returns to `/contractor-signup` while signed in:
  - Component detects `isSignedIn === true`
  - Shows "Redirecting to profile setup..." message
  - Navigates to `/profile-setup`

---

## PHASE 2: PROFILE SETUP (Route: `/profile-setup` - Sequential 5-Step Workflow)

**Component:** `ContractorProfileSetup.tsx` (COMPLETE - 400 lines)

### STEP 1: Basic Details (Name, Age, Phone)

**Route:** `/profile-setup?step=1` (or internal state `currentStep = "basic"`)

**What User Sees:**

- Progress Bar: 1/5 Steps
- Form Header: "Tell Us About You"
- Input Fields:
  - Name (text, required)
  - Age (number, required, must be ≥18)
  - Phone (tel, required)
- Back Button: Hidden (first step)
- Next Button: "Continue to Next Step"

**Validation Rules:**

```
✗ Name: Required, minimum 2 characters
✗ Age: Must be number, must be ≥18
✗ Phone: Must be valid phone format (South Africa)
✓ All fields filled → "Next" button enabled
```

**When User Clicks "Next" (Validation Passes):**

```
1. Client-side validation:
   - Check name not empty
   - Check age is number ≥18
   - Check phone not empty

2. API Call: POST /api/contractors/profile-basic
   Sends: { name, age, phone, userId }
   Backend: Upserts to contractor_profiles table

3. Response Success:
   - Show toast: "✓ Basic details saved"
   - Increment currentStep to "qualifications"
   - Render STEP 2 form

4. Response Error:
   - Show toast: "✗ Error saving basics. Please try again."
   - Stay on STEP 1
   - Allow user to retry
```

**Button State:**

- Initially: Next button disabled (no input)
- As user types: Button enables when all fields valid
- On submit: Button shows loading state, inputs disabled

---

### STEP 2: Qualifications & Certifications

**Route:** `/profile-setup?step=2`

**What User Sees:**

- Progress Bar: 2/5 Steps
- Form Header: "Upload Your Qualifications"
- File Upload Component:
  - Accept multiple files (up to 5)
  - Accepted formats: PDF, JPG, PNG, GIF
  - Max file size: 5MB per file
  - Drag-and-drop zone
  - File list showing uploaded files with remove buttons
- Description: "Upload certificates, licenses, or qualifications that prove your expertise"
- Back Button: "Back" (goes to STEP 1, saves state)
- Next Button: "Continue to Next Step"

**Validation Rules:**

```
✗ Must upload at least 1 file
✗ Files must be: PDF, JPG, PNG, GIF
✗ Each file max 5MB
✗ Max 5 files total
✓ At least 1 valid file selected → "Next" button enabled
```

**When User Clicks "Next" (Validation Passes):**

```
1. Client-side validation:
   - Check at least 1 file
   - Check all files are correct type
   - Check all files under 5MB

2. API Call: POST /api/contractors/vet-qualifications
   Sends: FormData with files + userId
   Backend:
   - Uploads files to Supabase Storage
   - Stores file URLs in contractor_profiles
   - Returns: { verified: boolean, reason?: string }

3. Response Success (verified: true):
   - Show toast: "✓ Qualifications verified!"
   - Increment currentStep to "type"
   - Render STEP 3 form

4. Response Success (verified: false):
   - Show toast: "⚠ Qualifications pending review"
   - Allow continue anyway (or require manual verification)
   - Increment currentStep to "type"
   - Render STEP 3 form

5. Response Error:
   - Show toast: "✗ Error uploading files. Please try again."
   - Stay on STEP 2
   - Keep uploaded files in state for retry
```

**Back Button:**

```
When user clicks "Back":
- Navigate to STEP 1
- Keep Step 1 data in state (name/age/phone preserved)
- Do NOT send API call
```

---

### STEP 3: Contractor Type Selection

**Route:** `/profile-setup?step=3`

**What User Sees:**

- Progress Bar: 3/5 Steps
- Form Header: "What's Your Specialty?"
- Checkbox Options (Multi-select - must choose at least 1):
  - [ ] Plumber
  - [ ] Electrician
  - [ ] Roofer
  - [ ] Painter
  - [ ] Carpenter
  - [ ] General Handyman
- Description: "Select all that apply - you can specialize in multiple areas"
- Back Button: "Back" (goes to STEP 2)
- Next Button: "Continue to Next Step"

**Visual State:**

```
Unchecked: ☐ Plumber
Checked: ☑ Plumber (with blue background/highlight)
```

**Validation Rules:**

```
✗ Must select at least 1 type
✗ Can select multiple types
✓ At least 1 selected → "Next" button enabled
```

**When User Clicks "Next" (Validation Passes):**

```
1. Client-side validation:
   - Check at least 1 type selected

2. API Call: POST /api/contractors/set-type
   Sends: { types: string[] } (e.g., ["plumber", "electrician"])
   Backend: Upserts types to contractor_profiles (comma-separated string)

3. Response Success:
   - Show toast: "✓ Specialty types saved"
   - Increment currentStep to "headshot"
   - Render STEP 4 form

4. Response Error:
   - Show toast: "✗ Error saving specialties. Please try again."
   - Stay on STEP 3
   - Keep selections in state for retry
```

---

### STEP 4: Headshot Upload

**Route:** `/profile-setup?step=4`

**What User Sees:**

- Progress Bar: 4/5 Steps
- Form Header: "Upload Your Headshot"
- Profile Photo Upload:
  - Single file upload
  - Accept: JPG, PNG, WebP
  - Max size: 2MB
  - Aspect ratio guidance: "Square format preferred"
  - Show uploaded image preview
  - Remove button to clear selection
- Description: "This helps homeowners feel confident about who they're hiring"
- Back Button: "Back" (goes to STEP 3)
- Next Button: "Continue to Next Step"

**Validation Rules:**

```
✗ Must upload exactly 1 file
✗ File must be: JPG, PNG, or WebP
✗ File max 2MB
✗ Image must be square or near-square (optional validation)
✓ Valid file selected → "Next" button enabled
```

**When User Clicks "Next" (Validation Passes):**

```
1. Client-side validation:
   - Check 1 file selected
   - Check file is JPG/PNG/WebP
   - Check file ≤ 2MB

2. API Call: POST /api/contractors/set-headshot
   Sends: FormData with file + userId
   Backend:
   - Uploads file to Supabase Storage (contractor-media bucket)
   - Returns public URL
   - Stores URL in contractor_profiles.headshot

3. Response Success:
   - Show toast: "✓ Headshot uploaded"
   - Increment currentStep to "banking"
   - Render STEP 5 form

4. Response Error:
   - Show toast: "✗ Error uploading headshot. Please try again."
   - Stay on STEP 4
   - Keep file in state for retry
```

---

### STEP 5: Banking Details (Payment Method)

**Route:** `/profile-setup?step=5`

**What User Sees:**

- Progress Bar: 5/5 Steps (FINAL STEP)
- Form Header: "How Will You Get Paid?"
- Input Fields (Required):
  - Bank Name (dropdown or text: "Standard Bank", "FNB", "Absa", "Nedbank", etc.)
  - Account Number (text, masking available)
  - Branch Code (text, 6 digits for South African banks)
- Description: "Your payment information is securely encrypted"
- Security Note: "🔒 Your banking details are encrypted and stored securely"
- Back Button: "Back" (goes to STEP 4)
- Finish Button: "Go Live & Start Receiving Bookings" (NOT "Next" - this is final)

**Validation Rules:**

```
✗ Bank Name: Must select/enter valid bank
✗ Account Number: Required, typically 10-12 digits
✗ Branch Code: Required, exactly 6 digits (SA format)
✓ All fields valid → "Go Live" button enabled
```

**When User Clicks "Go Live & Start Receiving Bookings" (Validation Passes):**

```
1. Client-side validation:
   - Check bankName not empty
   - Check accountNumber not empty (length 8-12)
   - Check branchCode exactly 6 digits

2. API Call: POST /api/contractors/set-banking
   Sends: { bankName, accountNumber, branchCode, userId }
   Backend:
   - ENCRYPTS banking details (never store unencrypted)
   - Upserts contractor_profiles
   - AUTO-UPDATE: Sets status = 'available' (goes LIVE)
   - Updates updated_at timestamp

3. Response Success:
   - Show toast: "✅ Welcome! You're now live!"
   - Show loading state with message:
     "🎉 Profile setup complete. You're now visible to homeowners!"
   - Wait 1.5 seconds
   - Navigate to: /contractor-dashboard

4. Response Error:
   - Show toast: "✗ Error saving banking details. Please try again."
   - Stay on STEP 5
   - Keep data in state for retry
   - Display specific error from backend (e.g., "Invalid bank code")
```

---

## PHASE 3: GOING LIVE (Route: `/contractor-dashboard`)

### What Happens After Bank Details Submitted

**Immediately After "Go Live" Click:**

```
1. Backend API updates contractor status to 'available'
2. Contractor becomes visible in matcher algorithm
3. Contractor_profiles.updated_at is set to NOW
4. Frontend shows success message + 1.5s delay
5. User auto-navigates to /contractor-dashboard
```

**On Contractor Dashboard:**

- Profile is now LIVE
- Status badge shows: "🟢 Live & Accepting Jobs"
- Can now receive real-time booking requests
- Realtime notifications when homeowner sends booking request
- Notification payload triggers sound/toast alert
- Contractor can accept/decline each booking

**Dashboard Features Once Live:**

1. **Real-time Bookings List:**
   - Shows: Homeowner name, location, damage type, budget
   - Two buttons per booking: "Accept" | "Decline"
   - Auto-update as new bookings arrive

2. **Payment History Tab:**
   - Shows all earnings
   - Date, homeowner name, amount, status
   - Query: `GET /api/payments/history/:userId?type=received`

3. **Profile Management:**
   - Can edit: types, headshot, banking details
   - Cannot edit once live: age, qualifications (locked)

---

## PHASE 4: BOOKING & PAYMENT FLOW (Once Live)

### Contractor Receives Booking

**Workflow:**

```
1. Homeowner reports damage → AI diagnoses → Checks contractor match
2. Contractor appears in homeowner's match list
3. Homeowner sees contractor profile + reviews
4. Homeowner ACCEPTS quote or sends BOOKING REQUEST to contractor

5. Contractor receives REAL-TIME PUSH NOTIFICATION:
   - Toast: "New booking from [Homeowner Name]"
   - Sound alert: ding.mp3
   - Notification payload shows:
     * Homeowner name & photo
     * Damage type
     * Proposed date/time
     * Budget/quote amount

6. Contractor opens dashboard → Sees new booking in "Pending Bookings"
7. Contractor clicks: "Accept" button
```

### Homeowner Initiates Payment

**Workflow:**

```
1. After contractor accepts booking, homeowner sees in tracking page:
   - Booking status: "ACCEPTED" (green checkmark)
   - Button: "Pay Now"

2. Homeowner clicks "Pay Now"
3. Opens payment modal/page with:
   - Quote amount in ZAR
   - Stripe CardElement for card input
   - Button: "Pay [amount] ZAR"

4. System flow:
   POST /api/payments/intent
   ↓
   Returns: { client_secret, intent_id }
   ↓
   confirmCardPayment(client_secret, { payment_method })
   ↓
   POST /api/payments/confirm { paymentIntentId, bookingId, userId }
   ↓
   Backend webhook receives payment_intent.succeeded
   ↓
   Updates booking status = 'completed'
   ↓
   Updates payments table with payment record

5. Contractor receives REAL-TIME UPDATE:
   - Booking status changes to: "PAID"
   - Payment appears in earnings history
   - Toast: "Payment received: R[amount]"
```

---

## Data Flow Summary

### Database Updates at Each Step

```
STEP 1: Basic Details
  contractor_profiles UPDATE:
    name, age, phone
    status: 'incomplete' (unchanged)
    profile_step: 1

STEP 2: Qualifications
  contractor_profiles UPDATE:
    qualifications_urls: [file1, file2, ...]
    verified: true/pending
    profile_step: 2

STEP 3: Contractor Type
  contractor_profiles UPDATE:
    types: 'plumber,electrician'
    profile_step: 3

STEP 4: Headshot
  contractor_profiles UPDATE:
    headshot_url: 'https://...'
    profile_step: 4

STEP 5: Banking
  contractor_profiles UPDATE:
    bank_name: 'Standard Bank'
    account_number: 'encrypted'
    branch_code: 'encrypted'
    status: 'available' ← GOES LIVE HERE
    profile_step: 5
    profile_completed_at: NOW
    updated_at: NOW
```

---

## Error Handling Flow

### If User Leaves Mid-Setup

**Scenario:** User completes Step 2, browser closes, returns next day

**Current Behavior:**

- User signs in again
- Redirected to `/profile-setup`
- Component loads previous data from contractor_profiles (profile_step = 2)
- Resumes at STEP 3 (where they left off)
- No lost progress

**Improvement Opportunity:**

```tsx
// On component mount:
1. Query GET /api/contractors/:userId/profile
2. Get response: { profile_step: 2 }
3. Set currentStep = steps[2] // Start at STEP 3
4. Show toast: "Welcome back! Let's continue..."
```

### File Upload Failures

**If Qualifications Upload Fails:**

```
- Show specific error: "File too large" or "Invalid format"
- User can remove failed file and re-upload
- Successful files remain in state

- Retry logic: "Retry Upload" button
- Or: "Skip for now" (mark as incomplete upload)
```

**If Headshot Upload Fails:**

```
- Show error: "Upload failed, please try again"
- Keep file in state for immediate retry
- User can replace file before retrying
```

### Banking Details Validation

**If Bank Code Invalid:**

```
- Error: "Invalid branch code for [bank name]"
- Show example format: "120251"
- User corrects and resubmits
```

---

## Routing Reference

| Route                   | Component              | Status         | Description                        |
| ----------------------- | ---------------------- | -------------- | ---------------------------------- |
| `/`                     | Home                   | ✅ Exists      | Landing page with contractor CTA   |
| `/contractor-signup`    | ContractorSignup       | ✅ Exists      | Signup info + Clerk SignUpButton   |
| `/profile-setup`        | ContractorProfileSetup | ✅ Implemented | 5-step setup wizard                |
| `/contractor-dashboard` | ContractorDashboard    | ✅ Exists      | Live dashboard, bookings, payments |
| Clerk Redirect          | afterSignUpUrl         | 🔧 TODO        | Must set to `/profile-setup`       |

---

## Implementation Checklist

- [x] ContractorSignup.tsx component created
- [x] ContractorProfileSetup.tsx with 5-step workflow
- [x] Backend endpoints (6 total):
  - [x] POST /api/contractors/profile-basic
  - [x] POST /api/contractors/vet-qualifications
  - [x] POST /api/contractors/set-type
  - [x] POST /api/contractors/set-headshot
  - [x] POST /api/contractors/set-banking
  - [x] GET /api/contractors/:userId/profile
- [x] Payment endpoints:
  - [x] POST /api/payments/intent
  - [x] POST /api/payments/confirm
  - [x] GET /api/payments/history/:userId
  - [x] POST /api/payments/webhook
- [ ] Home page: Add "Join as Contractor" button
- [ ] App.tsx: Import ContractorSignup, add `/contractor-signup` route
- [ ] Clerk: Configure afterSignUpUrl="/profile-setup"
- [ ] Test: End-to-end signup → profile setup → live → booking → payment

---

## Testing Scenarios

### Scenario 1: Complete First-Time Signup

```
1. Navigate to home page
2. Click "Join as Contractor"
3. Complete all 5 profile steps
4. Verify status = 'available' in Supabase
5. Verify redirected to /contractor-dashboard
6. Verify profile is LIVE (status badge shows 🟢)
```

### Scenario 2: Interrupted Setup + Resume

```
1. Start signup, complete steps 1-2
2. Close browser
3. Sign in again next day
4. Verify resume at step 3 (not step 1)
5. Complete remaining steps 3-5
6. Verify all data saved correctly
```

### Scenario 3: Full Booking Flow

```
1. Contractor completes profile (status = available)
2. Homeowner creates damage report
3. Contractor appears in match list
4. Homeowner sends booking request
5. Contractor receives real-time notification
6. Contractor accepts booking
7. Homeowner initiates payment
8. Payment completes
9. Contractor sees earnings updated in dashboard
```
