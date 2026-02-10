# 🎯 Contractor Onboarding Workflow - Precise Step-by-Step Detail

## Overview

Complete contractor profile setup workflow from initial registration through "Go Live" and first booking capability. This document details exactly what happens at each step when contractors interact with the system.

---

## CONTRACTOR JOURNEY MAP

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    CONTRACTOR COMPLETE ONBOARDING WORKFLOW                  │
└─────────────────────────────────────────────────────────────────────────────┘

Sign Up                  Login
  ↓                        ↓
Clerk Auth ─────────────────┐
                            ↓
                Check Role & Profile Status
                            ↓
        ┌───────────────────┴───────────────────┐
        ↓                                       ↓
    Role? = Contractor              Role? = Homeowner
        ↓                                       ↓
    profileStep?                        Go to Homeowner Dashboard
        ↓
    ┌───┴───┬───┬───┬───┬───┐
    ↓   ↓   ↓   ↓   ↓   ↓   ↓
    0   1   2   3   4   5   ✓
    ↓
STEP 1: Profile
    │
    ├─ [Collect Data]
    │  • Full Name
    │  • Age (validation: 18+)
    │  • Phone (validation: format)
    │  • Experience Years
    │  • Bio (optional)
    │
    ├─ [When "Next" Clicked]
    │  • Validate all fields frontend
    │  • Show loading spinner
    │  • POST /api/contractors/profile
    │  • Update Clerk: profileStep: 1
    │  • Show success toast
    │  • Redirect → STEP 2
    │
    └─ [If Validation Fails]
       • Show error toast
       • Highlight field
       • Prevent Next button click
       • Stay on STEP 1
    ↓
STEP 2: Qualifications
    │
    ├─ [Collect Data]
    │  • Drag-drop or click upload
    │  • Max 5MB per file
    │  • Types: License, Certificate, Insurance
    │  • Formats: PDF, JPG, PNG
    │
    ├─ [When "Next" Clicked]
    │  • Validate at least 1 file uploaded
    │  • Create FormData with files
    │  • Show upload progress
    │  • POST /api/contractors/qualifications
    │  • Update Clerk: profileStep: 2, qualificationStatus: pending
    │  • Show "Under Review" toast
    │  • Redirect → STEP 3
    │
    ├─ [If Validation Fails]
    │  • Show error: "Upload at least one document"
    │  • Toast: "Documents required"
    │  • Stay on STEP 2
    │
    └─ [When "Back" Clicked]
       • Navigate → STEP 1
       • Preserve any uploaded files in state
       • Show warning: "Unsaved changes"
    ↓
STEP 3: Trade Specializations
    │
    ├─ [Collect Data]
    │  • Multi-select from 6 options
    │  • Plumber (Wrench icon)
    │  • Electrician (Zap icon)
    │  • Carpenter (Hammer icon)
    │  • Painter (Brush icon)
    │  • Roofer (Home icon)
    │  • General Repair (Settings icon)
    │  • Min 1, Max 5 selections
    │
    ├─ [When Card Clicked]
    │  • Toggle selection state
    │  • Show checkmark on selected
    │  • Update counter (X/5)
    │  • If 6th selected: Show toast "Max 5 allowed"
    │
    ├─ [When "Next" Clicked]
    │  • Validate 1-5 selected
    │  • Show loading spinner
    │  • POST /api/contractors/specializations
    │    {specializations: ["plumber", "electrician"]}
    │  • Update Clerk: profileStep: 3, specializations: [...]
    │  • Show success toast
    │  • Redirect → STEP 4
    │
    ├─ [If Validation Fails]
    │  • Show error: "Select at least one specialization"
    │  • Toast notification
    │  • Stay on STEP 3
    │
    └─ [When "Back" Clicked]
       • Navigate → STEP 2
       • Restore selected choices
    ↓
STEP 4: Professional Headshot
    │
    ├─ [Collect Data - Option A: File Upload]
    │  • Click to select JPG/PNG
    │  • Max 5MB
    │  • Show preview in circle
    │
    ├─ [Collect Data - Option B: Camera]
    │  • Click "Take Photo"
    │  • Request camera permission
    │  • Capture live photo
    │  • Show preview in circle
    │
    ├─ [When "Change" Clicked]
    │  • Open file picker again
    │  • Replace current preview
    │
    ├─ [When "Next" Clicked]
    │  • Validate 1 image uploaded
    │  • Read file as Base64/Blob
    │  • Show upload progress (if large)
    │  • POST /api/contractors/headshot
    │  • Update Clerk: profileStep: 4, headshotUrl: [url]
    │  • Show success toast
    │  • Redirect → STEP 5
    │
    ├─ [If Validation Fails]
    │  • Show error: "Upload a professional photo"
    │  • Toast: "Photo required"
    │  • Highlight upload area
    │  • Stay on STEP 4
    │
    └─ [When "Back" Clicked]
       • Navigate → STEP 3
       • Preserve uploaded photo
    ↓
STEP 5: Payment Banking Details
    │
    ├─ [Collect Data]
    │  • Bank Name (required)
    │  • Account Holder (required)
    │  • Account Number (required, password input)
    │  • Routing Number (required)
    │  • SWIFT Code (optional)
    │  • Confirmation Checkbox (required)
    │
    ├─ [When Each Field Changes]
    │  • Real-time validation
    │  • Highlight errors
    │  • Enable/disable "Go Live" button
    │  • Button disabled until all required fields + checkbox
    │
    ├─ [When "🎉 Go Live!" Clicked]
    │  • Validate all fields
    │  • Confirm checkbox is checked
    │  • Show loading: "Processing payment setup..."
    │  • POST /api/contractors/payment-setup
    │    {
    │      bankName,
    │      accountHolder,
    │      accountNumber,  // ENCRYPTED
    │      routingNumber,  // ENCRYPTED
    │      swiftCode
    │    }
    │  • Backend encrypts sensitive data (AES-256)
    │  • Update Database:
    │    - contractor.status = "active"
    │    - contractor.paymentStatus = "verified"
    │    - contractor.goLiveDate = NOW()
    │  • Update Clerk: profileStep: 5, contractorStatus: "active", goLiveDate: NOW()
    │  • Show success toast: "Going live..."
    │  • Redirect → SUCCESS PAGE
    │
    ├─ [If Validation Fails]
    │  • Show error toast per field
    │  • Highlight problematic fields
    │  • Disable "Go Live" button
    │  • Show inline errors
    │  • Stay on STEP 5
    │
    ├─ [If Checkbox Not Checked]
    │  • "Go Live" button stays disabled
    │  • Show hint: "Please confirm your details"
    │  • When checked, button enables
    │
    └─ [When "Back" Clicked]
       • Navigate → STEP 4
       • Preserve entered banking data in state
    ↓
SUCCESS PAGE: 🎉 Go Live Celebration
    │
    ├─ [Display]
    │  • Bouncing emojis (🎉, 🚀, ⭐)
    │  • "Congratulations! You're Now Live"
    │  • Status: "🟢 LIVE & ACCEPTING BOOKINGS"
    │  • What happens next:
    │    - Profile visible to homeowners
    │    - Real-time booking notifications
    │    - Manage jobs from dashboard
    │    - Track earnings
    │
    ├─ [Qualifications Status]
    │  • Show: "Under Review 24-48 hours"
    │  • Admin receives notification
    │  • Admin verifies documents
    │  • Contractor notified when verified
    │
    ├─ [Auto-Redirect Countdown]
    │  • Timer: "Redirecting in 5 seconds..."
    │  • Counts 5 → 4 → 3 → 2 → 1 → 0
    │  • Auto-navigate → /contractor-dashboard
    │
    ├─ [When "Go to Dashboard Now" Clicked]
    │  • Skip timeout
    │  • Navigate → /contractor-dashboard
    │
    ├─ [Dashboard Features Now Available]
    │  • ✅ Active status visible
    │  • ✅ View incoming booking requests
    │  • ✅ Accept/reject bookings
    │  • ✅ Schedule appointments
    │  • ✅ Track earnings
    │  • ✅ View customer messages
    │  • ✅ Rate and review after jobs
    │
    └─ [Database State]
       • contractor.status = "active"
       • contractor.profileStep = 5
       • contractor.qualificationStatus = "pending" → "verified" (after admin review)
       • contractor.visibility = "public"
       • contractor.acceptingBids = true
```

---

## DETAILED STEP-BY-STEP INTERACTIONS

### **STEP 1: PROFILE INFORMATION**

**Route:** `/contractor/step-1-profile`  
**Progress:** 20% Complete

#### Form Fields

```
┌─ Full Name (Text Input)
│  └─ Required, min 2 chars, max 50 chars
│
├─ Age (Number Input)
│  └─ Required, min 18, max 110
│  └─ Validation: "Must be at least 18 years old"
│
├─ Phone (Tel Input)
│  └─ Required, international format
│  └─ Validation: Must match +27XXXXXXXXX format (South Africa)
│  └─ Error if invalid: "Please enter a valid phone number"
│
├─ Email (Read-Only Display)
│  └─ Pre-filled from Clerk
│  └─ Example: john@example.com
│  └─ Cannot be edited on this page
│
├─ Years of Experience (Number Input)
│  └─ Required, min 0, max 70
│  └─ Hint: "How many years have you been in the trade?"
│
└─ Bio / Summary (Text Area)
   └─ Optional, max 500 chars
   └─ Placeholder: "Tell homeowners about your experience..."
   └─ Character counter: "0/500"
```

#### User Interactions

**Scenario 1: Valid Form - Click "Next"**

```
1. User fills all required fields:
   Full Name: "John Smith"
   Age: 35
   Phone: "+27823456789"
   Experience: 12
   Bio: "Expert plumber with 12 years..."

2. Click "Next" button
   ↓
3. Frontend validates:
   ✓ Name not empty
   ✓ Age >= 18
   ✓ Phone matches format
   ✓ Experience >= 0
   ↓
4. Button shows loading spinner: "Loading..."
   (Button disabled, prevents double-click)
   ↓
5. Sends POST request to backend:
   POST /api/contractors/profile
   Body: {
     fullName: "John Smith",
     age: 35,
     phone: "+27823456789",
     yearsExperience: 12,
     bio: "Expert plumber...",
     userId: "clerk_user_xyz"
   }
   ↓
6. Backend processes:
   • Validates input server-side
   • Creates/updates contractor profile
   • Returns: { success: true, profileId: "prof_123" }
   ↓
7. Frontend receives response:
   • Updates Clerk metadata: profileStep = 1
   • Shows success toast: "✓ Profile saved! Moving to next step..."
   • Redirects to STEP 2 (after 1 second delay)
   ↓
8. User lands on Step 2: Qualifications page
```

**Scenario 2: Missing Required Field - Click "Next"**

```
1. User leaves "Full Name" empty
2. Click "Next" button
   ↓
3. Frontend validates:
   ✗ Name IS empty
   ↓
4. Validation fails - frontend action:
   • Highlight "Full Name" field in red
   • Show error message: "Full name is required"
   • Show red toast: "Please fill in all required fields"
   • Button returns to normal state
   • Page stays on STEP 1
   ↓
5. User cannot proceed until field is filled
6. Once filled:
   • Error highlight disappears
   • "Next" button becomes active again
```

**Scenario 3: Invalid Age - Click "Next"**

```
1. User enters Age: 17
2. Click "Next" button
   ↓
3. Frontend validates:
   ✗ Age < 18
   ↓
4. Validation fails:
   • Highlight Age field in red/orange
   • Show error: "You must be at least 18 years old"
   • Show warning toast
   • Stay on STEP 1
   ↓
5. User corrects to Age: 18+
6. Can now proceed
```

**Scenario 4: Click "Back" Button**

```
Note: There is no previous step, so behavior may vary:
Option A: Dialog appears: "Are you sure? You haven't saved yet. Go back to main signup?"
Option B: Stay on STEP 1 with message: "This is the first step. Continue or skip?"
Option C: Navigate to /contractor-signup

Recommendation: Show modal: "Your profile will be saved. Continue setup later?"
 ├─ [Yes] → Navigate to /contractor-signup
 └─ [No] → Stay on STEP 1
```

---

### **STEP 2: QUALIFICATIONS - DOCUMENT UPLOAD**

**Route:** `/contractor/step-2-qualifications`  
**Progress:** 40% Complete

#### Upload Zone & File Handling

```
┌─────────────────────────────────────┐
│                                     │
│     📁 UPLOAD QUALIFICATIONS        │
│                                     │
│  Drag files here or click to browse │
│                                     │
│  Supported: PDF, JPG, PNG          │
│  Max size: 5MB per file            │
│                                     │
└─────────────────────────────────────┘
```

#### User Interactions

**Scenario 1: Upload Files via Drag-Drop**

```
1. User drags file from desktop:
   "plumbing_license.pdf" (size: 2.5MB)
   ↓
2. Drag over upload zone:
   • Zone highlights in blue
   • Shows: "Drop files here"
   ↓
3. Drop file on zone
   ↓
4. Frontend validates:
   ✓ File type is PDF
   ✓ File size 2.5MB < 5MB limit
   ↓
5. File uploads immediately:
   • Shows progress bar: "Uploading... 50%"
   • Displays file icon: "📄 plumbing_license.pdf"
   ↓
6. Upload completes:
   • Progress bar disappears
   • File appears in list
   • Shows: [📄 plumbing_license.pdf | 2.5 MB | ✓]
   • Can select document type dropdown
   • Shows "Remove" button (trash icon)
   ↓
7. User can now upload more files or click "Next"
```

**Scenario 2: Upload File > 5MB**

```
1. User tries to drag "video_demo.mp4" (size: 12MB)
   ↓
2. Drop on zone
   ↓
3. Frontend validates:
   ✗ File size 12MB > 5MB limit
   ↓
4. Upload rejected:
   • Toast error: "File too large. Max 5MB per file"
   • File does NOT appear in list
   • User must select smaller file
```

**Scenario 3: Click to Upload**

```
1. User clicks upload zone
   ↓
2. File picker dialog opens
   • Filter shows: "PDF, JPG, PNG"
   ↓
3. User selects: "insurance_certificate.jpg" (size: 1.2MB)
   ↓
4. File dialogue closes
   ↓
5. Frontend validates:
   ✓ JPG format allowed
   ✓ 1.2MB < 5MB
   ↓
6. Uploads with progress:
   • Progress bar appears
   • Shows thumbnail for image
   ↓
7. Upload complete:
   • Thumbnail displays in list
   • Shows: [🖼️ insurance_certificate.jpg | 1.2 MB | ✓]
   • Dropdown to select: License / Certificate / Insurance / Other
```

**Scenario 4: Select Document Type**

```
1. User uploaded: "certificate.pdf"
2. System shows dropdown: "Select type..."
   ├─ License
   ├─ Certificate
   ├─ Insurance
   └─ Other
3. User clicks "Certificate"
   ↓
4. File now labeled: "📄 Certificate: certificate.pdf"
   (This helps admin categorize docs)
```

**Scenario 5: Multiple Files Upload**

```
1. User uploads 3 documents:
   • certificate.pdf (2MB)
   • license.jpg (1MB)
   • insurance.pdf (500KB)
   ↓
2. All files shown in list:
   [🖼️ certificate.pdf | 2 MB | [License ▼] | ×]
   [📄 license.jpg    | 1 MB | [Cert... ▼] | ×]
   [📄 insurance.pdf  | 500KB| [Insur ▼] | ×]
   ↓
3. User clicks "Next"
```

**Scenario 6: Click "Remove" on File**

```
1. User clicks trash icon on "certificate.pdf"
   ↓
2. Confirmation appears (optional):
   "Remove this file?"
   ├─ [Yes] → Remove file
   └─ [No] → Keep file
   ↓
3. File disappears from list
   ↓
4. If no files remain:
   • "Next" button becomes disabled
   • Shows hint: "Please upload at least one file"
```

**Scenario 7: All Documents Uploaded - Click "Next"**

```
1. User has uploaded 2 documents with types selected
2. Click "Next"
   ↓
3. Frontend validates:
   ✓ At least 1 file uploaded
   ✓ Each file has type selected? (Optional)
   ↓
4. Button shows loading: "Processing documents..."
   ↓
5. Creates FormData:
   FormData {
     files: [file1, file2],
     documentTypes: ["Certificate", "Insurance"],
     userId: "clerk_user_xyz"
   }
   ↓
6. Sends: POST /api/contractors/qualifications
   ↓
7. Backend processes:
   • Uploads files to Supabase Storage
   • Creates database records
   • Marks status: "pending_verification"
   • Returns: { success: true, uploadedCount: 2 }
   ↓
8. Frontend receives response:
   • Updates Clerk metadata:
     profileStep = 2
     qualificationStatus = "pending"
   • Shows toast: "✓ Documents uploaded! Admin will review within 24-48 hours"
   • Redirects to STEP 3 (after 1 second)
   ↓
9. User lands on Step 3: Specializations
```

**Scenario 8: No Files Uploaded - Click "Next"**

```
1. Upload zone is empty (no files)
2. User clicks "Next"
   ↓
3. Frontend validates:
   ✗ At least 1 file required
   ↓
4. Validation fails:
   • "Next" button disabled (won't respond)
   • Upload zone highlights in red
   • Error message: "Please upload at least one document"
   • Toast: "Qualifications required to proceed"
   • Stay on STEP 2
```

**Scenario 9: Click "Back"**

```
1. User has uploaded files
2. Click "Back" button
   ↓
3. Dialog appears: "You have unsaved changes. Go back?"
   ├─ [Yes] → Files cleared, navigate to STEP 1
   └─ [No] → Stay on STEP 2, keep files
```

---

### **STEP 3: TRADE SPECIALIZATIONS - SELECTION**

**Route:** `/contractor/step-3-specializations`  
**Progress:** 60% Complete

#### Specialization Cards Layout

```
┌──────────────────────────────────────────────────────────┐
│  SELECT YOUR SPECIALIZATIONS (Select 1-5)               │
│                                                           │
│  ┌─────────────────┐  ┌─────────────────┐              │
│  │  🔧 PLUMBER    │  │  ⚡ ELECTRICIAN │              │
│  │ Water systems, │  │ Electrical sys, │              │
│  │ pipes, fixtures│  │ wiring, repairs │              │
│  │      [✓]       │  │      [ ]        │              │
│  └─────────────────┘  └─────────────────┘              │
│                                                           │
│  ┌─────────────────┐  ┌─────────────────┐              │
│  │  🔨 CARPENTER   │  │  🎨 PAINTER    │              │
│  │ Wood work,      │  │ Interior &      │              │
│  │ furniture       │  │ exterior paint  │              │
│  │      [ ]       │  │      [ ]        │              │
│  └─────────────────┘  └─────────────────┘              │
│                                                           │
│  ┌─────────────────┐  ┌─────────────────┐              │
│  │  🏠 ROOFER      │  │  ⚙️  GENERAL    │              │
│  │ Roof repairs &  │  │ Various home    │              │
│  │ maintenance     │  │ repairs         │              │
│  │      [ ]       │  │      [ ]        │              │
│  └─────────────────┘  └─────────────────┘              │
│                                                           │
│  Selected: 1/5                                            │
│  [← Back]  [Next →]                                      │
└──────────────────────────────────────────────────────────┘
```

#### User Interactions

**Scenario 1: Click to Select Specialization**

```
1. User sees 6 cards (all unselected initially)
   ↓
2. Click on "PLUMBER" card
   ↓
3. Immediate visual feedback:
   • Card highlights in blue
   • Checkmark appears: ✓
   • Slight shadow/lift effect (raised appearance)
   • Counter updates: "1/5"
   ↓
4. User clicks "ELECTRICIAN" card
   ↓
5. Both cards now selected:
   • PLUMBER: [✓] (highlighted)
   • ELECTRICIAN: [✓] (highlighted)
   • Counter: "2/5"
   ↓
6. User can select up to 5 cards total
```

**Scenario 2: Deselect Card - Click Again**

```
1. User clicks selected "PLUMBER" card again
   ↓
2. Card deselects:
   • Highlight disappears
   • Checkmark removed
   • Card returns to original appearance
   • Counter: "1/5" (decremented from 2)
```

**Scenario 3: Try to Select 6th Specialization**

```
1. User has selected 5 cards (max)
   Selected: [Plumber, Electrician, Carpenter, Painter, Roofer] = 5/5
   ↓
2. Tries to click 6th card "GENERAL REPAIR"
   ↓
3. Card click prevented:
   • Card does NOT select
   • Toast warning: "Maximum 5 specializations allowed"
   • Counter stays at "5/5"
   • "Next" button remains enabled
```

**Scenario 4: Mix & Match Selection**

```
1. User clicks cards in any order:
   Click #1: Plumber → 1/5
   Click #2: Roofer → 2/5
   Click #3: Plumber (deselect) → 1/5
   Click #4: Electrician → 2/5
   Click #5: Painter → 3/5
   ↓
2. At any point, shows current selection:
   "You selected: Electrician, Painter, Roofer"
   (shown below counter as a list or tags)
```

**Scenario 5: Click "Next" with Valid Selection**

```
1. User has selected 2-3 specializations
   Selected: [Plumber, Electrician, Carpenter] = 3/5
   ↓
2. Click "Next" button
   ↓
3. Frontend validates:
   ✓ 1-5 specializations selected (has 3)
   ✓ All valid options
   ↓
4. Button shows loading: "Processing..."
   ↓
5. Sends: POST /api/contractors/specializations
   Body: {
     specializations: ["plumber", "electrician", "carpenter"],
     userId: "clerk_user_xyz"
   }
   ↓
6. Backend processes:
   • Updates contractor profile
   • Stores specializations
   • Returns: { success: true }
   ↓
7. Frontend receives response:
   • Updates Clerk metadata:
     profileStep = 3
     specializations = ["plumber", "electrician", "carpenter"]
   • Shows toast: "✓ Specializations saved!"
   • Redirects to STEP 4 (after 1 second)
   ↓
8. User lands on Step 4: Headshot
```

**Scenario 6: Click "Next" with NO Selection**

```
1. User hasn't selected any specialization
   Selected: 0/5
   ↓
2. Click "Next" button
   ↓
3. Frontend validates:
   ✗ 0 specializations selected (requires min 1)
   ↓
4. Validation fails:
   • Button does NOT proceed
   • Toast error: "Please select at least one specialization"
   • Cards highlight in red/orange (warning state)
   • Stay on STEP 3
```

**Scenario 7: Click "Back"**

```
1. User is on STEP 3
2. Click "Back" button
   ↓
3. Navigate to STEP 2
4. Previous selections (if any) in state are cleared
   OR preserved (depending on implementation)
5. User can re-upload documents
```

---

### **STEP 4: PROFESSIONAL HEADSHOT - PHOTO UPLOAD**

**Route:** `/contractor/step-4-headshot`  
**Progress:** 80% Complete

#### UI Layout

```
┌─────────────────────────────────────────┐
│  UPLOAD YOUR PROFESSIONAL PHOTO        │
│                                         │
│          [Upload Tips ▼]               │
│                                         │
│      ┌──────────────────┐              │
│      │                  │              │
│      │   ⭕ [Photo]     │              │
│      │    (circular)    │              │
│      │                  │              │
│      └──────────────────┘              │
│                                         │
│  [📁 Choose File] [📷 Take Photo]    │
│                                         │
│  (If photo already uploaded:)         │
│  [Change Photo] [Remove]              │
│                                         │
│  Tips:                                  │
│  ✓ Use good lighting                   │
│  ✓ Clear headshot                      │
│  ✓ Professional appearance             │
│  ✓ Face clearly visible                │
│                                         │
│  [← Back]  [Next →]                    │
└─────────────────────────────────────────┘
```

#### User Interactions

**Scenario 1: Upload Photo via File Browser**

```
1. User clicks "[📁 Choose File]" button
   ↓
2. File picker dialog opens
   • Shows: All supported image files
   • Filter: *.jpg, *.jpeg, *.png
   ↓
3. User selects: "headshot.jpg" (size: 1.2MB)
   ↓
4. File browser closes
   ↓
5. Frontend validates:
   ✓ File is JPG/PNG
   ✓ Size 1.2MB < 5MB limit
   ✓ File has valid image data
   ↓
6. Reads file with FileReader API:
   • Converts to Base64 or Blob
   • Creates preview image
   ↓
7. Preview displays:
   • Circular container
   • Shows actual photo in circle
   • "Ready to upload" indicator
   ↓
8. UI updates:
   • "[📁 Choose File]" button changes to "[📁 Change Photo]"
   • "[Remove]" button appears
   • Photo displays in circle
```

**Scenario 2: Take Photo via Camera**

```
1. User clicks "[📷 Take Photo]" button
   ↓
2. Browser requests camera permission:
   • Dialog: "Allow camera access?"
   ├─ [Allow] → Camera activates
   └─ [Block] → Access denied, show error
   ↓
3. If allowed, camera view appears:
   • Live video feed displayed
   • "[Capture]" button in center
   • "[Cancel]" button
   ↓
4. User frames photo and clicks "[Capture]"
   ↓
5. Photo captured:
   • Camera view closes
   • Photo appears in circular preview
   • UI updates same as file upload
   ↓
6. User can still click "[📁 Change Photo]" to select different image
```

**Scenario 3: Invalid File Type**

```
1. User tries to upload: "document.pdf"
   ↓
2. Frontend validates:
   ✗ PDF not supported (only JPG/PNG)
   ↓
3. Upload rejected:
   • Toast error: "Only JPG and PNG images are supported"
   • File picker closes
   • No preview appears
   • Stay on STEP 4
```

**Scenario 4: File Too Large**

```
1. User tries to upload: "high_res_photo.png" (6MB)
   ↓
2. Frontend validates:
   ✗ 6MB > 5MB limit
   ↓
3. Upload rejected:
   • Toast error: "File size exceeds 5MB limit"
   • No preview appears
   ↓
4. User must select smaller file
```

**Scenario 5: Change Previously Uploaded Photo**

```
1. Photo already uploaded and showing in circle
2. User clicks "[📁 Change Photo]" button
   ↓
3. File picker opens again
   ↓
4. User selects new: "better_photo.jpg"
   ↓
5. New photo replaces old one:
   • Circular preview updates
   • Old photo discarded
   • New photo ready to submit
```

**Scenario 6: Remove Photo**

```
1. Photo uploaded and showing in circle
2. User clicks "[Remove]" button
   ↓
3. Confirmation dialog:
   "Remove this photo? You'll need to upload a new one."
   ├─ [Yes, Remove] → Photo deleted
   └─ [Cancel] → Photo stays
   ↓
4. If removed:
   • Circular preview clears
   • Shows placeholder/empty circle
   • "[📁 Choose File]" button returns (not "Change")
   • "[Remove]" button disappears
   • "Next" button becomes disabled
```

**Scenario 7: Click "Next" with Valid Photo**

```
1. User has uploaded and confirmed photo
   • Circular preview shows photo
   • "[Change Photo]" and "[Remove]" buttons visible
   ↓
2. Click "Next" button
   ↓
3. Frontend validates:
   ✓ Photo is uploaded
   ✓ Photo file exists
   ↓
4. Button shows loading: "Uploading photo..."
   ↓
5. Prepares FormData:
   FormData {
     headshot: (file blob),
     userId: "clerk_user_xyz"
   }
   ↓
6. Sends: POST /api/contractors/headshot
   ↓
7. Backend processes:
   • Uploads to Supabase Storage
   • Generates public URL
   • Stores URL in database
   • Returns: { success: true, headshotUrl: "https://..." }
   ↓
8. Frontend receives response:
   • Updates Clerk metadata:
     profileStep = 4
     headshotUrl = "https://..."
   • Shows toast: "✓ Photo saved!"
   • Redirects to STEP 5 (after 1 second)
   ↓
9. User lands on Step 5: Payment Details
```

**Scenario 8: Click "Next" without Photo**

```
1. No photo uploaded (empty circle)
   ↓
2. Click "Next" button
   ↓
3. Frontend validates:
   ✗ No photo file present
   ↓
4. Validation fails:
   • "Next" button disabled
   • Upload zone highlights red
   • Error message: "Please upload a professional photo"
   • Toast: "Photo required to proceed"
   • Stay on STEP 4
```

**Scenario 9: Click "Back"**

```
1. User on STEP 4 with photo uploaded
2. Click "Back" button
   ↓
3. Navigate to STEP 3
   (Photo preserved in component state)
4. User can modify specializations
5. Clicking "Next" again returns to STEP 4 (photo still there)
```

---

### **STEP 5: BANKING DETAILS FOR PAYMENTS**

**Route:** `/contractor/step-5-payment`  
**Progress:** 100% Complete (Final Step)

#### Form Layout

```
┌──────────────────────────────────────────────┐
│  COMPLETE YOUR BANKING DETAILS              │
│  (Step 5 of 5 - Final Step)                │
│                                              │
│  ⚠️  SECURITY: AES-256 Encrypted            │
│                                              │
│  Bank Name                                   │
│  [________________________]                 │
│  *Required                                  │
│                                              │
│  Account Holder Name                        │
│  [________________________]                 │
│  Must match your bank records               │
│                                              │
│  Account Number                             │
│  [••••••••••••••••••]                       │
│  (Password field for security)              │
│  *Required                                  │
│                                              │
│  Routing Number / ABA                       │
│  [________________________]                 │
│  *Required, 9 digits                        │
│                                              │
│  SWIFT Code (International)                 │
│  [________________________]                 │
│  Optional, for international transfer       │
│                                              │
│  ┌────────────────────────────────────────┐ │
│  │ ✓ Security Information                │ │
│  │                                        │ │
│  │ Your banking details are encrypted  │ │
│  │ with AES-256 encryption. We never    │ │
│  │ store full account numbers.          │ │
│  │                                        │ │
│  │ Payments are processed securely      │ │
│  │ through our payment provider.        │ │
│  └────────────────────────────────────────┘ │
│                                              │
│  ☐ I confirm my banking details are correct │
│    (Checkbox required before going live)    │
│                                              │
│  [← Back]  [🎉 Go Live!]                   │
│  (Go Live button disabled until checkbox)   │
└──────────────────────────────────────────────┘
```

#### User Interactions

**Scenario 1: Fill Form Fields - Valid Data**

```
1. User enters data:
   Bank Name: "Standard Bank South Africa"
   Account Holder: "John Smith"
   Account Number: "9876543210" (shown as dots: ••••••••••)
   Routing Number: "012345678" (or SA Bank Code)
   SWIFT Code: "SBZAZAJJXXX" (optional)
   ↓
2. Each field validated in real-time:
   • Bank Name: min 2 chars
   • Account Holder: must match name from STEP 1
   • Account Number: valid length and format
   • Routing: exactly 9 digits, numeric only
   ↓
3. Visual feedback per field:
   ✓ Green checkmark = valid
   ✗ Red X = invalid
   • Error message appears below field if invalid
```

**Scenario 2: Account Number Password Field**

```
1. User types in Account Number field
   ↓
2. Input is TYPE="password"
   • Characters display as dots: •••••••••••
   • Real value protected from screen viewers
   • Password manager (browser) may offer to save
   ↓
3. User can't see actual number typed
   • Provides privacy/security on shared computers
   ↓
4. User can select "Show" button (eye icon) if provided
   • Toggle to reveal actual numbers temporarily
```

**Scenario 3: Checkbox Not Checked - Try to Go Live**

```
1. All form fields filled validly
   ↓
2. Checkbox "I confirm..." is UNCHECKED
   ↓
3. User clicks "[🎉 Go Live!]" button
   ↓
4. Button is DISABLED (grayed out):
   • Click does nothing
   • Tooltip/hint: "Please confirm your banking details"
   ↓
5. User must CHECK the checkbox first
   ↓
6. Once checked:
   • Button becomes ENABLED (blue/clickable)
   • Hint/tooltip disappears
```

**Scenario 4: Check Confirmation Checkbox**

```
1. User reviews all entered data
2. Checkbox is unchecked
3. User clicks checkbox: ☐ → ☑
   ↓
4. Checkbox now checked: ☑
   ↓
5. "[🎉 Go Live!]" button becomes enabled:
   • Changes from gray to blue/primary color
   • Becomes clickable
   • Ready for submission
```

**Scenario 5: Click "[🎉 Go Live!]" with Valid Data**

```
1. All conditions met:
   ✓ All required fields filled
   ✓ All fields validated successfully
   ✓ Checkbox CHECKED
   ↓
2. User clicks "[🎉 Go Live!]" button
   ↓
3. Button shows loading state:
   • Text changes to: "Processing..."
   • Spinner appears
   • Button becomes disabled (prevents double-click)
   ↓
4. Frontend validates all fields one more time:
   ✓ Bank Name not empty
   ✓ Account Holder not empty
   ✓ Account Number valid (min 8 chars)
   ✓ Routing Number exactly 9 digits
   ✓ Checkbox is true
   ↓
5. Prepares encrypted payload:
   {
     bankName: "Standard Bank",
     accountHolder: "John Smith",
     accountNumber: "9876543210",  // Will be encrypted on backend
     routingNumber: "012345678",    // Will be encrypted on backend
     swiftCode: "SBZAZAJJXXX"      // Optional
   }
   ↓
6. Sends: POST /api/contractors/payment-setup
   Header: "Authorization: Bearer [clerk_token]"
   ↓
7. Backend processes:
   • Validates all inputs server-side
   • Encrypts sensitive fields (AES-256):
     - accountNumber
     - routingNumber
   • Stores encrypted in database
   • Creates contractor payment record
   • Updates contractor status: "active"
   • Sets goLiveDate: NOW()
   • Returns: {
       success: true,
       status: "active",
       redirectUrl: "/contractor/go-live-success"
     }
   ↓
8. Frontend receives response:
   • Validates: response.success === true
   • Updates Clerk metadata:
     profileStep = 5
     contractorStatus = "active"
     goLiveDate = "2024-01-15T10:30:00Z"
   ↓
9. Show success actions:
   • Toast: "✓ Payment details saved! Going live..."
   • Button returns to normal state
   • Page fades/transitions
   ↓
10. Redirect to SUCCESS PAGE after 1-2 second delay
    Navigate → /contractor/go-live-success
```

**Scenario 6: Invalid Routing Number Format**

```
1. User enters Routing Number: "12345" (only 5 digits)
   ↓
2. Field validation triggers:
   ✗ Must be exactly 9 digits
   ↓
3. Visual feedback:
   • Field highlights in red/orange
   • Error message: "Routing number must be exactly 9 digits"
   • Red X icon appears
   ↓
4. "[🎉 Go Live!]" button stays disabled
   ↓
5. User cannot submit until corrected
   ↓
6. User fixes: "012345678" (9 digits)
   ↓
7. Error clears:
   • Field returns to normal color
   • Green checkmark appears
   • Button becomes enabled
```

**Scenario 7: Account Holder Mismatch**

```
1. STEP 1 name was: "John Smith"
2. On STEP 5, user enters: "Jane Smith"
   ↓
2. Field validation warning (optional):
   • Yellow/orange warning: "Does not match your profile name"
   • User can override if using business account
   • Or user corrects to match
   ↓
3. User can still proceed:
   • Recommendation: Allow both personal and business names
   • Backend can flag for manual verification
```

**Scenario 8: Missing Required Field - Click "Go Live"**

```
1. User leaves Bank Name empty
   ↓
2. Click "[🎉 Go Live!]" button
   ↓
3. Frontend validates:
   ✗ Bank Name is required
   ↓
4. Validation fails:
   • Button does NOT process
   • Bank Name field highlights red
   • Error message: "Bank name is required"
   • Toast: "Please fill in all required fields"
   • Stay on STEP 5
```

**Scenario 9: Click "Back"**

```
1. User on STEP 5 with partial data
2. Click "[← Back]" button
   ↓
3. Dialog confirmation (optional):
   "You have unsaved changes. Go back?"
   ├─ [Yes, go back] → Navigate to STEP 4
   └─ [No, continue] → Stay on STEP 5
   ↓
4. If yes: Navigate to STEP 4
   • Headshot photo is preserved
   • Can edit if needed
   • "Next" returns to STEP 5
   • Banking data is NOT saved (lost)
```

**Scenario 10: Network Error - Backend Fails**

```
1. User fills all fields correctly
2. Clicks "[🎉 Go Live!]"
3. Request sent to backend
   ↓
4. Backend error (500, timeout, etc):
   • Button returns to normal state
   • Error toast: "Failed to process. Please try again."
   • Detailed error if available: "Connection timeout"
   • Contractor data NOT saved
   ↓
5. User can retry immediately
   • All form fields still filled
   • Just click "[🎉 Go Live!]" again
```

---

### **SUCCESS PAGE: GO LIVE CELEBRATION**

**Route:** `/contractor/go-live-success`  
**Auto-Redirect Destination:** `/contractor-dashboard`  
**Auto-Redirect Delay:** 5 seconds

#### Page Display

```
┌─────────────────────────────────────────────────────┐
│                                                     │
│  ┌─ Bouncing Emojis (animation) ──────────────┐  │
│  │                                            │  │
│  │    🎉       🚀       ⭐                    │  │
│  │    (bounce) (bounce) (bounce)              │  │
│  │                                            │  │
│  └────────────────────────────────────────────┘  │
│                                                     │
│  ╔═════════════════════════════════════════╗      │
│  ║  ✓ Congratulations!                     ║      │
│  ║                                         ║      │
│  ║  You're Now Live on Discovari AI        ║      │
│  ║                                         ║      │
│  ║  🟢 LIVE & ACCEPTING BOOKINGS            ║      │
│  ╚═════════════════════════════════════════╝      │
│                                                     │
│  What Happens Now                                  │
│  ───────────────────────────────────────────      │
│  ✓ Your profile is visible to all homeowners     │
│  ✓ You'll receive real-time booking notifications│
│  ✓ Manage all jobs from your dashboard           │
│  ✓ Track earnings and payments in real-time      │
│                                                     │
│  ┌─────────────────────────────────────────────┐ │
│  │  📋 Qualifications Under Review             │ │
│  │                                             │ │
│  │  Your documents are being verified by our  │ │
│  │  admin team. You'll be notified when       │ │
│  │  verified (usually within 24-48 hours).   │ │
│  └─────────────────────────────────────────────┘ │
│                                                     │
│  Redirecting to dashboard in 5 seconds...        │
│  [Go to Dashboard Now]                           │
│  [View Profile]                                  │
│                                                     │
└─────────────────────────────────────────────────────┘
```

#### User Experience

**Scenario 1: Page Loads After Going Live**

```
1. POST /api/contractors/payment-setup succeeded
   ↓
2. Frontend redirected to /contractor/go-live-success
   ↓
3. Page displays:
   • Bouncing emojis animate
   • Success message displays
   • Status badge shows: 🟢 LIVE & ACCEPTING BOOKINGS
   • 4-item "What happens now" list appears
   • Qualifications review notice displays
   ↓
4. Countdown timer starts:
   • "Redirecting to dashboard in 5 seconds..."
   • Shows: 5 → 4 → 3 → 2 → 1 → 0
   ↓
5. After 5 seconds:
   • Timer reaches 0
   • Page automatically navigates to /contractor-dashboard
   • Auto-redirect is transparent (no page reload appearance)
```

**Scenario 2: Click "Go to Dashboard Now"**

```
1. User on success page
2. Clicks "[Go to Dashboard Now]" button
   ↓
3. Skip countdown timer
   ↓
4. Navigate immediately to /contractor-dashboard
   ↓
5. Dashboard page loads:
   • Shows contractor profile
   • Status: "🟢 ACTIVE"
   • Shows incoming booking requests (if any)
   • Shows earnings dashboard
   • Available actions:
     - View bookings
     - Message homeowners
     - Track schedule
     - Update profile
     - View earnings
```

**Scenario 3: Click "View Profile"**

```
1. User on success page
2. Clicks "[View Profile]" button
   ↓
3. Navigate to /profile
   ↓
4. Profile page displays:
   • Full name from STEP 1
   • Photo from STEP 4
   • Specializations from STEP 3
   • Ratings (initially empty)
   • Bio from STEP 1
   • Contact info
   • Status badge: 🟢 ACTIVE
   ↓
5. User can edit profile or continue to dashboard
```

---

## DATABASE STATE AFTER COMPLETION

### Contractor Record

```javascript
{
  id: "contractor_abc123",
  userId: "clerk_user_xyz",

  // STEP 1: Profile
  fullName: "John Smith",
  age: 35,
  phone: "+27823456789",
  email: "john@example.com",
  yearsExperience: 12,
  bio: "Expert plumber with 12 years experience",

  // STEP 2: Qualifications
  documents: [
    {
      id: "doc_1",
      url: "s3://bucket/certificates/doc_1.pdf",
      type: "License",
      uploadedAt: "2024-01-15T10:00:00Z",
      verificationStatus: "pending" | "approved" | "rejected"
    },
    {
      id: "doc_2",
      url: "s3://bucket/certificates/doc_2.jpg",
      type: "Certificate",
      uploadedAt: "2024-01-15T10:05:00Z",
      verificationStatus: "pending"
    }
  ],
  qualificationStatus: "pending"|"verified"|"rejected",

  // STEP 3: Specializations
  specializations: ["plumber", "general_repair"],

  // STEP 4: Headshot
  headshotUrl: "s3://bucket/headshots/contractor_abc123.jpg",
  headshotUploadedAt: "2024-01-15T10:10:00Z",

  // STEP 5: Payment
  paymentDetails: {
    bankName: "Standard Bank South Africa",
    accountHolder: "John Smith",
    // accountNumber: ENCRYPTED,
    // routingNumber: ENCRYPTED,
    swiftCode: "SBZAZAJJXXX",
    encryptedAt: "2024-01-15T10:15:00Z",
    verificationStatus: "verified"
  },

  // Status Fields
  status: "active",  // Values: "pending", "setup_incomplete", "active", "suspended", "inactive"
  profileStep: 5,    // Values: 0-5 (0=not started, 5=complete)
  contractorStatus: "active",  // "setup", "active", "inactive", "banned"
  goLiveDate: "2024-01-15T10:15:05Z",  // When they went live
  acceptingBids: true,
  visibility: "public",

  // Metadata for Search & Filtering
  ratings: {
    averageRating: null,  // null until first review
    totalReviews: 0,
    responseTime: null
  },

  // System Fields
  createdAt: "2024-01-15T09:00:00Z",
  updatedAt: "2024-01-15T10:15:05Z",

  // Location (from profile or elsewhere)
  serviceArea: ["Johannesburg", "Pretoria"],
  coordinates: { lat: -25.7461, lng: 28.2312 }
}
```

### Clerk User Metadata Updates

```javascript
user.publicMetadata = {
  role: "contractor",
  profileStep: 5, // 0-5
  contractorStatus: "active", // setup|active|inactive|banned
  contractorId: "contractor_abc123",
  specializations: ["plumber", "general_repair"],
  qualificationStatus: "pending", // pending|verified|rejected
  headshotUrl: "s3://...jpg",
  goLiveDate: "2024-01-15T10:15:05Z",
  acceptingBids: true,
  averageRating: null,
  totalReviews: 0,
};
```

---

## NOTIFICATION FLOW

### Emails Sent (Optional but Recommended)

1. **After STEP 1 Complete (Profile)**

   ```
   Subject: Welcome to Discovari AI, John!
   Body: You've completed Step 1. Next, upload your qualifications.
   CTA: [Continue to Step 2]
   ```

2. **After STEP 2 Complete (Qualifications)**

   ```
   Subject: Documents Submitted for Verification
   Body: Your qualifications have been submitted for review.
         We'll verify them within 24-48 hours.
   CTA: [Continue to Step 3]
   ```

3. **After STEP 3 Complete (Specializations)**

   ```
   Subject: Specializations Confirmed
   Body: You're 60% through the setup. Two more steps to go live!
   CTA: [Upload Photo]
   ```

4. **After STEP 4 Complete (Headshot)**

   ```
   Subject: Photo Uploaded Successfully
   Body: One final step: Add your banking details to start earning!
   CTA: [Add Banking Details]
   ```

5. **After STEP 5 Complete (Payment + Go Live)**

   ```
   Subject: 🎉 You're Now LIVE on Discovari AI!
   Body: Congratulations! Your profile is now visible to homeowners.
         Watch for booking requests in your dashboard.
   CTA: [View Dashboard] [View Profile]
   ```

6. **After Qualification Verification (Admin Review)**
   ```
   Subject: Your Qualifications Have Been Verified ✓
   Body: Your documents have been reviewed and approved.
         You're fully verified to receive bookings.
   CTA: [View Dashboard]
   OR
   Subject: Qualifications Need Review
   Body: We need more information about your qualifications.
         Please resubmit documents.
   CTA: [Update Qualifications]
   ```

### Admin Notifications (Internal)

1. **New Contractor Signed Up**

   ```
   Admin receives: "New contractor registration"
   Details: Name, Specializations, Location
   Action: Review dashboard for pending verification
   ```

2. **Documents Uploaded for Review**

   ```
   Admin receives: Notification about documents
   Action: Review documents in admin panel
   Approve/Reject options
   ```

3. **Contractor Gone Live**
   ```
   Admin receives: "[Contractor Name] is now LIVE"
   Useful for tracking new contractors
   Ensures quality control
   ```

---

## ERROR HANDLING & EDGE CASES

### Step 1: Profile Form

| Error         | Cause                  | Display                       | Action            |
| ------------- | ---------------------- | ----------------------------- | ----------------- |
| Missing Name  | User leaves empty      | Red field + error text        | Prevent Next      |
| Age < 18      | User enters 17         | Red field + "Must be 18+"     | Prevent Next      |
| Invalid Phone | Non-numeric characters | Red field + format error      | Prevent Next      |
| Network Error | Backend unreachable    | Toast: "Connection failed"    | Offer retry       |
| Server Error  | 500 response           | Toast: "Error saving profile" | Show retry button |

### Step 2: Qualifications

| Error           | Cause                  | Display                       | Action            |
| --------------- | ---------------------- | ----------------------------- | ----------------- |
| No files        | User clicks Next empty | Red zone + error message      | Prevent Next      |
| File > 5MB      | Large PDF              | Toast: "File too large"       | Reject file       |
| Wrong format    | TXT/DOCX uploaded      | Toast: "Only PDF/JPG/PNG"     | Reject file       |
| Upload fails    | Network interruption   | Toast: "Upload failed"        | Offer retry       |
| Incomplete form | Types not selected     | Toast: "Select document type" | Require selection |

### Step 3: Specializations

| Error          | Cause                | Display                | Action              |
| -------------- | -------------------- | ---------------------- | ------------------- |
| No selection   | User clicks Next     | Red cards + error      | Prevent Next        |
| Over-selection | 6th card clicked     | Toast: "Max 5 allowed" | Prevent select      |
| API timeout    | Slow server response | Show spinner > 5s      | Offer timeout/retry |

### Step 4: Headshot

| Error           | Cause                   | Display                       | Action            |
| --------------- | ----------------------- | ----------------------------- | ----------------- |
| No photo        | Click Next empty        | Red zone + error              | Prevent Next      |
| Wrong format    | Non-image file          | Toast: "Images only"          | Reject file       |
| Too large       | Photo > 5MB             | Toast: "File too large"       | Reject file       |
| Camera denied   | User rejects permission | Toast: "Camera access denied" | Offer file upload |
| Corrupted image | Bad file data           | Toast: "Invalid image file"   | Ask retry         |

### Step 5: Payment

| Error                      | Cause                  | Display                   | Action           |
| -------------------------- | ---------------------- | ------------------------- | ---------------- |
| Missing fields             | Leave empty            | Red field + error text    | Prevent Go Live  |
| Invalid routing            | Not 9 digits           | Red field + format error  | Prevent Go Live  |
| Checkbox unchecked         | Not confirmed          | Button disabled           | Require check    |
| Encryption fails           | Backend error          | Toast: "Processing error" | Offer retry      |
| Payment verification fails | Invalid details        | Toast: "Verify details"   | Show form errors |
| Account already exists     | Duplicate bank account | Warning: "Account exists" | Check/proceed    |

---

## SUCCESS METRICS & TRACKING

### Completion Tracking

```
Total Sign-ups → % Step 1 → % Step 2 → % Step 3 → % Step 4 → % Step 5 → % Go Live

Example:
100 sign-ups
└─ 90 start Step 1 (90%)
   └─ 80 complete Step 1 (89%)
      └─ 75 start Step 2 (84%)
         └─ 65 complete Step 2 (73%)
            └─ 60 start Step 3 (67%)
               └─ 58 complete Step 3 (65%)
                  └─ 55 start Step 4 (61%)
                     └─ 50 complete Step 4 (56%)
                        └─ 48 start Step 5 (54%)
                           └─ 45 go live (50%)

Drop-off Analysis:
- Step 1→2: 5% (reasons: qualification requirement)
- Step 2→3: 10% (reasons: document upload friction)
- Step 4→5: 3% (reasons: banking concern)
```

### Time Tracking

```
Average time per step:
- Step 1: 3-5 minutes
- Step 2: 10-15 minutes (file upload)
- Step 3: 2-3 minutes
- Step 4: 3-5 minutes
- Step 5: 2-3 minutes
TOTAL: 20-30 minutes
```

---

## CONCLUSION

This workflow ensures:
✅ Clear progression from signup → live contractor  
✅ Proper verification & quality control  
✅ Secure payment information handling  
✅ Seamless user experience with feedback at each step  
✅ Admin oversight & verification process  
✅ Contractor ready for first bookings upon completion

The entire onboarding takes ~20-30 minutes and contractors are immediately visible to homeowners upon "Go Live".
