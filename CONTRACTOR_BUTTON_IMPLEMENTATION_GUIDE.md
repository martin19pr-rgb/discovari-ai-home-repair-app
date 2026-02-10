# Contractor Signup Button Routes - Visual Implementation Guide

## Complete User Journey - Step-by-Step with Button Actions

---

## PHASE 1: HOME PAGE TO CONTRACTOR SIGNUP

### Step 1: Home Page (`/`)

**Visual Layout:**

```
┌─────────────────────────────────────────────────────────┐
│                    DISCOVARI AI                         │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  AI-Powered Home Repairs Made Simple                    │
│                                                          │
│  [Get Started as Homeowner] [Join as Contractor]        │
│                                                          │
│  How It Works:                                           │
│  1️⃣  Report the Issue                                   │
│  2️⃣  Get Matched with Contractors                       │
│  3️⃣  Schedule & Pay                                     │
│                                                          │
│  Ready to fix your home?                                │
│  [Get Started for Free]                                 │
│                                                          │
└─────────────────────────────────────────────────────────┘
```

**When User Clicks "Join as Contractor" Button:**

```
Button: "Join as Contractor"
  ↓
  onClick: Navigate to /contractor-signup
  ↓
  Route: /contractor-signup component renders
  ↓
  Check: if (isSignedIn) navigate("/profile-setup")
  ↓
  Display: Contractor signup info + Clerk SignUpButton
```

---

### Step 2: Contractor Signup Page (`/contractor-signup`)

**Visual Layout:**

```
┌─────────────────────────────────────────────────────────┐
│   ← Back         DISCOVARI AI                           │
├─────────────────────────────────────────────────────────┤
│                                                          │
│                   💼  Briefcase Icon                    │
│                                                          │
│         Join as a Contractor                            │
│                                                          │
│  Connect with homeowners across South Africa.           │
│  Grow your business with our AI-powered matching.       │
│                                                          │
│  ┌─ Benefits ──────────────────────────────────┐       │
│  │ 🛡️ Verified Clients  │  💼 Easy Booking   │       │
│  │ Work with screened    │ Manage jobs and   │       │
│  │ homeowners            │ schedules easily  │       │
│  └──────────────────────────────────────────────┘       │
│                                                          │
│  Get Started in 3 Steps:                                │
│  1. Sign up with your email or phone                    │
│  2. Complete your contractor profile with              │
│     specialties and certifications                      │
│  3. Start receiving job requests from homeowners        │
│                                                          │
│  ┌───────────────────────────────────────────┐         │
│  │ 💼 Sign Up as Contractor                  │         │
│  │ [PRIMARY ACTION BUTTON]                   │         │
│  └───────────────────────────────────────────┘         │
│                                                          │
│  Already have an account? Sign in here                  │
│                                                          │
└─────────────────────────────────────────────────────────┘
```

**When User Clicks "Sign Up as Contractor" Button:**

```
Button: "Sign Up as Contractor" (Clerk SignUpButton)
  ↓
  onClick: Opens Clerk Modal (signup form)
  ↓
  User fills: Email/Phone + Password
  ↓
  Clerk: Validates input, hashes password
  ↓
  Clerk: Creates contractor user account
  ↓
  Clerk: Emits: isSignedIn = true event
  ↓
  Clerk Webhook: Calls afterSignUpUrl = "/profile-setup"
  ↓
  Component Detects: useAuth() { isSignedIn: true, isLoaded: true }
  ↓
  useEffect Triggers:
    if (isLoaded && isSignedIn) {
      navigate("/profile-setup")
    }
  ↓
  Display: "Redirecting to profile setup..." message
  ↓
  Application Routes: /profile-setup path
  ↓
  Render: <ContractorProfileSetup /> component
```

**Clerk Configuration Required (in main.tsx or App root):**

```tsx
// File: frontend/src/main.tsx or App.tsx initialization

import { ClerkProvider } from "@clerk/clerk-react";

<ClerkProvider
  publishableKey={import.meta.env.VITE_CLERK_PUBLISHABLE_KEY}
  afterSignUpUrl="/profile-setup" // ← CRITICAL CONFIGURATION
  afterSignInUrl="/contractor-dashboard" // Optional: where to go after signin
>
  <App />
</ClerkProvider>;
```

---

## PHASE 2: PROFILE SETUP PAGE (`/profile-setup`) - 5 STEP WIZARD

### Full Profile Setup Workflow

```
User successfully signed up
  ↓
RedirectedTo: /profile-setup
  ↓
Component Initializes:
  - currentStep = "basic"
  - profileData = { name: "", age: "", phone: "", ... }
  - files = []
  - headshotFile = null
  - isLoading = false
  - progress = 20% (1/5 steps)
  ↓
┌─────────────────────────────────────────────┐
│ STEP 1: Basic Details (20% Progress)        │
├─────────────────────────────────────────────┤
│ Progress: ████░░░░░░░░░░░░░░░ 20%          │
│                                              │
│ Tell Us About You                            │
│                                              │
│ Name: [text input]                           │
│ Age: [number input]                          │
│ Phone: [tel input]                           │
│                                              │
│       [Back (disabled)] [Next (disabled)]   │
│                                              │
│ (Next button enables when all fields filled)│
└─────────────────────────────────────────────┘
  ↓
USER ACTION: Fills form + Clicks "Next"
  ↓
Validation Check:
  ✓ name.length > 0
  ✓ age >= 18
  ✓ phone.length > 5
  ✓ All valid? Proceed
  ✗ Not valid? Show toast error + stay on step
  ↓
API Call: POST /api/contractors/profile-basic
  Body: { name, age, phone, userId }
  ↓
Backend Response:
  ✓ Success: { success: true }
    └─ Show toast: "✓ Basic details saved"
  ✗ Error: { error: "Invalid age" }
    └─ Show toast: "✗ Error: Invalid age"
    └─ Stay on STEP 1
  ↓
Move to Next Step:
  - currentStep = "qualifications"
  - progress = 40% (2/5 steps)
  - Re-render with STEP 2 form
  ↓
┌─────────────────────────────────────────────┐
│ STEP 2: Qualifications (40% Progress)       │
├─────────────────────────────────────────────┤
│ Progress: ████████░░░░░░░░░░░░ 40%         │
│                                              │
│ Upload Your Qualifications                   │
│                                              │
│ Drag & drop or click to upload:              │
│ [Drag files here or click to upload]         │
│ (PDF, JPG, PNG, GIF - max 5MB each)          │
│                                              │
│ Files selected: 2                            │
│ ✓ certificate.pdf (2.3MB)                    │
│ ✓ license.jpg (1.1MB)                        │
│ Remove × | Remove ×                          │
│                                              │
│ [Back] [Next (enabled)]                     │
└─────────────────────────────────────────────┘
  ↓
USER ACTION: Selects 1-5 files + Clicks "Next"
  ↓
Validation Check:
  ✓ files.length >= 1
  ✓ All files accepted type
  ✓ All files <= 5MB
  ✓ All valid? Proceed to upload
  ✗ Not valid? Show specific error + stay
  ↓
API Call: POST /api/contractors/vet-qualifications
  Body: FormData { files = File[], userId }
  ↓
Backend Processing:
  - Upload to Supabase Storage (qualifications bucket)
  - Return file URLs
  - Run verification check (stub)
  - Update contractor_profiles record
  ↓
Backend Response:
  ✓ Success: { verified: true, urls: [...] }
    └─ Show toast: "✓ Qualifications verified!"
  ✗ Error: Validation failed
    └─ Show toast: "✗ Upload failed. Please retry."
    └─ Keep files in state for retry
  ↓
Move to Next Step (regardless of verified status):
  - currentStep = "type"
  - progress = 60% (3/5 steps)
  ↓
┌─────────────────────────────────────────────┐
│ STEP 3: Contractor Type (60% Progress)      │
├─────────────────────────────────────────────┤
│ Progress: ████████████░░░░░░░░░░ 60%       │
│                                              │
│ What's Your Specialty?                       │
│                                              │
│ Select all that apply:                       │
│ ☐ Plumber                                    │
│ ☑ Electrician        (checked)              │
│ ☐ Roofer                                     │
│ ☐ Painter                                    │
│ ☑ Carpenter          (checked)              │
│ ☐ General Handyman                           │
│                                              │
│ [Back] [Next (enabled - 2 selected)]        │
│                                              │
│ (Each checkbox press updates state)          │
└─────────────────────────────────────────────┘
  ↓
USER ACTION: Selects type(s) + Clicks "Next"
  ↓
Validation Check:
  ✓ types.length >= 1
  ✓ At least one selected? Proceed
  ✗ None selected? Show error + stay
  ↓
API Call: POST /api/contractors/set-type
  Body: { types: ["electrician", "carpenter"], userId }
  ↓
Backend Response:
  ✓ Success: { success: true }
    └─ Show toast: "✓ Specialty types saved"
  ✗ Error: Server error
    └─ Show toast: "✗ Error saving. Please try again."
    └─ Stay on STEP 3
  ↓
Move to Next Step:
  - currentStep = "headshot"
  - progress = 80% (4/5 steps)
  ↓
┌─────────────────────────────────────────────┐
│ STEP 4: Headshot Upload (80% Progress)      │
├─────────────────────────────────────────────┤
│ Progress: ████████████████░░░░░░░░ 80%     │
│                                              │
│ Upload Your Headshot                         │
│                                              │
│ [Upload profile photo or click]              │
│ (JPG, PNG, WebP - max 2MB)                   │
│                                              │
│ [Image Preview - 200x200px]                  │
│                                              │
│ [Back] [Next (disabled until image)]        │
└─────────────────────────────────────────────┘
  ↓
USER ACTION: Selects 1 image file + Clicks "Next"
  ↓
Validation Check:
  ✓ headshotFile exists
  ✓ File is JPG/PNG/WebP
  ✓ File <= 2MB
  ✓ All valid? Proceed to upload
  ✗ Not valid? Show error (e.g., "File too large")
  ↓
API Call: POST /api/contractors/set-headshot
  Body: FormData { file, userId }
  ↓
Backend Response:
  ✓ Success: { success: true, imageUrl: "https://..." }
    └─ Show toast: "✓ Headshot uploaded"
  ✗ Error: Upload failed
    └─ Show toast specific error
    └─ Stay on STEP 4
  ↓
Move to Next Step (FINAL STEP):
  - currentStep = "banking"
  - progress = 100% (5/5 steps)
  ↓
┌─────────────────────────────────────────────┐
│ STEP 5: Banking Details (100% Progress)     │
├─────────────────────────────────────────────┤
│ Progress: ████████████████████░░░░░░ 100%  │
│                                              │
│ How Will You Get Paid?                       │
│                                              │
│ Bank Name: [select: Standard Bank,...]       │
│ Account Number: [text input]                 │
│ Branch Code: [text input - 6 digits]         │
│                                              │
│ 🔒 Your banking details are encrypted       │
│                                              │
│ [Back] [Go Live & Start Rec. Bookings]      │
│        (enabled when all fields valid)      │
└─────────────────────────────────────────────┘
  ↓
USER ACTION: Fills banking details + Clicks "Go Live"
  ↓
Validation Check:
  ✓ bankName not empty
  ✓ accountNumber valid length
  ✓ branchCode exactly 6 digits
  ✓ All valid? Proceed
  ✗ Not valid? Show specific error + stay
  ↓
API Call: POST /api/contractors/set-banking
  Body: { bankName, accountNumber, branchCode, userId }
  ↓
Backend Processing:
  - ENCRYPT accountNumber + branchCode
  - UPDATE contractor_profiles:
    * bank_name = "Standard Bank"
    * account_number = encrypted
    * branch_code = encrypted
    * status = 'available' ← GOES LIVE HERE
    * profile_completed_at = NOW
    * updated_at = NOW
  ↓
Backend Response:
  ✓ Success: { success: true, status: 'available' }
    └─ Show toast: "✅ Welcome! You're now live!"
  ✗ Error: { error: "Invalid branch code" }
    └─ Show toast specific error
    └─ Stay on STEP 5
  ↓
On Success:
  - Button shows loading state
  - Display message: "🎉 Profile setup complete..."
  - Wait 1.5 seconds
  - Navigate to: /contractor-dashboard
  ↓
Contractor Dashboard Displays:
  - 🟢 Live & Accepting Jobs (status badge)
  - 0 New Bookings (realtime updates)
  - Earnings this month: R0.00
  - Continue to accept bookings + process payments
```

---

## Button Reference Guide

### HOME PAGE Buttons

| Button                     | Route                | Component        | Condition     | Action                        |
| -------------------------- | -------------------- | ---------------- | ------------- | ----------------------------- |
| "Get Started as Homeowner" | `/signup/homeowner`  | Home.tsx line 27 | Show if !user | Navigate to homeowner signup  |
| "Join as Contractor"       | `/contractor-signup` | Home.tsx line 30 | Show if !user | Navigate to contractor signup |

### CONTRACTOR SIGNUP PAGE Buttons

| Button                  | Route            | Component                     | Condition           | Action                   |
| ----------------------- | ---------------- | ----------------------------- | ------------------- | ------------------------ |
| "Back"                  | `/`              | ContractorSignup.tsx line 24  | Always visible      | Navigate back to home    |
| "Sign Up as Contractor" | Modal            | ContractorSignup.tsx line 101 | Show if !isSignedIn | Open Clerk signup modal  |
| Status Display          | `/profile-setup` | ContractorSignup.tsx line 108 | Show if isSignedIn  | Display redirect message |

### PROFILE SETUP PAGE Buttons

| Step | Button                               | Action                                 | Condition                      |
| ---- | ------------------------------------ | -------------------------------------- | ------------------------------ |
| 1-4  | "Back"                               | Go to previous step                    | Always enabled (except step 1) |
| 1-4  | "Next"                               | Validate + Submit + Go to next         | Enabled when valid             |
| 5    | "Back"                               | Go to Step 4                           | Always enabled                 |
| 5    | "Go Live & Start Receiving Bookings" | Submit banking + Navigate to dashboard | Enabled when valid             |

---

## API Endpoint Reference

### Endpoints Called During Signup Flow

```
1. POST /api/contractors/profile-basic
   When: User completes Step 1
   Body: { name, age, phone, userId }
   Response: { success: true } or { error: "message" }

2. POST /api/contractors/vet-qualifications
   When: User completes Step 2
   Body: FormData { files[], userId }
   Response: { verified: bool, urls: [] }

3. POST /api/contractors/set-type
   When: User completes Step 3
   Body: { types: string[], userId }
   Response: { success: true }

4. POST /api/contractors/set-headshot
   When: User completes Step 4
   Body: FormData { file, userId }
   Response: { success: true, imageUrl: "..." }

5. POST /api/contractors/set-banking
   When: User completes Step 5
   Body: { bankName, accountNumber, branchCode, userId }
   Response: { success: true, status: 'available' }

6. GET /api/contractors/:userId/profile (optional)
   When: Component mounts (to resume if interrupted)
   Response: { name, age, phone, types, verified, profile_step, ... }
```

---

## State Management Flow

### Component State Object

```tsx
interface ProfileData {
  name: string;
  age: string;
  phone: string;
  types: string[];
  bankName: string;
  accountNumber: string;
  branchCode: string;
}

Component State:
{
  currentStep: "basic" | "qualifications" | "type" | "headshot" | "banking"
  currentStepIndex: 0-4
  profileData: ProfileData
  files: File[]
  headshotFile: File | null
  isLoading: boolean
  progress: number (calculated as ((currentStepIndex + 1) / 5) * 100)
}
```

### State Transitions

```
Initial:
  currentStep = "basic"
  profileData = { name: "", age: "", phone: "", types: [], ... }
  isLoading = false

After Step 1 Submit:
  currentStep = "qualifications"
  profileData.name = "John"
  profileData.age = "32"
  profileData.phone = "0712345678"

After Step 2 Submit:
  currentStep = "type"
  files = [File, File]

After Step 3 Submit:
  currentStep = "headshot"
  profileData.types = ["plumber", "electrician"]

After Step 4 Submit:
  currentStep = "banking"
  headshotFile = File

After Step 5 Submit:
  Navigate to "/contractor-dashboard"
  Backend sets status = "available"
```

---

## Error Handling Scenarios

### Scenario: Network Error During Step 1

```
User fills: name="John", age="32", phone="0712345678"
User clicks: "Next"
Request: POST /api/contractors/profile-basic
Status: ❌ Network timeout
↓
Toast: "✗ Connection lost. Please check your internet."
Button: "Next" shows error state
User can: Click "Back" or retry "Next"
State: Form data preserved
```

### Scenario: File Too Large in Step 2

```
User selects: file.pdf (6MB)
Toast immediately: "✗ File too large (max 5MB)"
File: NOT added to selection
User action: Select smaller file
File: Added to selection
```

### Scenario: Invalid Branch Code in Step 5

```
User enters: branchCode = "12345" (5 digits)
User clicks: "Go Live"
Toast: "✗ Branch code must be exactly 6 digits"
Button: Stays enabled for correction
User enters: branchCode = "120251" (6 digits)
User clicks: "Go Live" again
Success: Proceeds
```

---

## Testing Checklist

### E2E Test: Complete Signup to Live Status

```
[ ] Navigate to /
[ ] Click "Join as Contractor"
[ ] Verify: Route is /contractor-signup
[ ] Click "Sign Up as Contractor"
[ ] Fill Clerk form: email + password
[ ] Submit
[ ] Verify: Redirected to /profile-setup
[ ] STEP 1: Fill name, age (>=18), phone -> Click Next
[ ] Verify: Toast "✓ Basic details saved"
[ ] STEP 2: Select 1-5 files -> Click Next
[ ] Verify: Toast "✓ Qualifications verified"
[ ] STEP 3: Select 1+ types -> Click Next
[ ] Verify: Toast "✓ Specialty types saved"
[ ] STEP 4: Select 1 image -> Click Next
[ ] Verify: Toast "✓ Headshot uploaded"
[ ] STEP 5: Fill banking details -> Click "Go Live"
[ ] Verify: Toast "✅ Welcome! You're now live!"
[ ] Verify: Redirected to /contractor-dashboard
[ ] Verify: Status badge shows "🟢 Live & Accepting Jobs"
[ ] Verify: Supabase contractor_profiles.status = "available"
[ ] Verify: Contractor appears in matching algorithm
```

### Test: Leave Mid-Setup and Resume

```
[ ] Start signup, complete Step 1-2
[ ] Close browser or navigate away
[ ] Sign in again next day
[ ] Verify: Resume at Step 3 (not Step 1)
[ ] Complete remaining steps 3-5
[ ] Verify: All data saved correctly
[ ] Verify: Status = "available"
```

### Test: Form Validation

```
[ ] STEP 1 - Try to proceed without age: Should fail
[ ] STEP 1 - Enter age < 18: Should fail with message
[ ] STEP 2 - Try to proceed without files: Should fail
[ ] STEP 2 - Try to upload 6MB file: Should fail immediately
[ ] STEP 3 - Try to proceed without selecting type: Should fail
[ ] STEP 4 - Try to upload .gif file: Should fail (not in list)
[ ] STEP 5 - Try 5-digit branch code: Should fail
```

---

## Summary: Button Click Flow

```
HOME PAGE
"Join as Contractor" →
  Route /contractor-signup

SIGNUP PAGE
"Sign Up as Contractor" →
  Clerk Modal
  User creates account
  Clerk afterSignUpUrl triggers

PROFILE SETUP
Step 1 "Next" → Submit → Step 2
Step 2 "Next" → Upload → Submit → Step 3
Step 3 "Next" → Submit → Step 4
Step 4 "Next" → Upload → Submit → Step 5
Step 5 "Go Live & Start Receiving Bookings" →
  Submit Banking
  Backend sets status='available'

CONTRACTOR DASHBOARD
Profile is LIVE
Ready to receive bookings
Realtime notifications on new requests
Accept bookings, receive payments
```
