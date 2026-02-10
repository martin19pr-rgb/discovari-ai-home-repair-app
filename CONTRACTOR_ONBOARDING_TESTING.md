# Contractor Onboarding - Testing & Integration Guide

## Overview

The contractor onboarding workflow has been fully implemented with 5 steps + success page. This document outlines how to test and verify the contractor onboarding flow end-to-end.

## Quick Start - Testing the Onboarding Flow

### Prerequisites

- Node.js 18+ installed
- Frontend dependencies installed (`npm install`)
- Dev server running (`npm run dev`)
- Clerk authentication configured in .env.local
- Backend API running (optional for full testing with API calls)

### Step 1: Start the Frontend Dev Server

```bash
cd frontend
npm install
npm run dev
```

**Expected Result:**

- Vite dev server starts on `http://localhost:5173`
- No compilation errors
- App loads successfully

### Step 2: Sign Up as New Contractor

1. Navigate to `http://localhost:5173/contractor-signup`
2. Click "Sign Up as Contractor" button
3. Complete Clerk signup form (email/password or social login)
4. You'll be automatically redirected to `/contractor/step-1-profile`

**Expected Result:**

- Clerk modal appears
- After signup, automatically redirected to Step 1

---

## Contractor Onboarding Pages - End-to-End Testing

### **Step 1: Profile Information** (`/contractor/step-1-profile`)

**What to Test:**

- Form displays with all 6 fields:
  - Full Name (required)
  - Age (required, must be 18+)
  - Phone (required)
  - Email (read-only, pre-filled from Clerk)
  - Years of Experience (required)
  - Bio (optional)
- Progress bar shows **20%**
- Validation works

**Test Scenarios:**

| Scenario          | Action                                  | Expected                                               |
| ----------------- | --------------------------------------- | ------------------------------------------------------ |
| **Valid Input**   | Fill all required fields → Click "Next" | Form submits, shows success toast, navigates to Step 2 |
| **Missing Name**  | Leave name empty → Click "Next"         | Error toast: "Full name is required"                   |
| **Invalid Age**   | Enter age 17 → Click "Next"             | Error toast: "You must be at least 18 years old"       |
| **Invalid Phone** | Enter "123" → Click "Next"              | Error toast: "Please enter a valid phone number"       |
| **Loading State** | Click "Next" and wait                   | Button shows loading spinner                           |
| **Back Button**   | Click "Back"                            | Stays on page or goes to contractor signup page        |

**Sample Test Data:**

```
Full Name: John Smith
Age: 35
Phone: +27823456789
Email: john@example.com (auto-filled)
Years of Experience: 12
Bio: Expert plumber with 12 years experience
```

**Post-Submission Verification:**

- Check browser console for API call: `POST /api/contractors/profile`
- Clerk user metadata should update: `profileStep: 1`

---

### **Step 2: Qualifications** (`/contractor/step-2-qualifications`)

**What to Test:**

- Upload zone displays (dashed border)
- Drag-drop functionality works
- Click to upload works
- File preview shows for images/PDFs
- File type selector works
- Progress bar shows **40%**

**Test Scenarios:**

| Scenario                 | Action                              | Expected                                               |
| ------------------------ | ----------------------------------- | ------------------------------------------------------ |
| **Upload Valid PDF**     | Drag PDF or click to upload         | File appears in list with preview, type selector shows |
| **Upload Valid Images**  | Upload JPG/PNG                      | Images show as thumbnails                              |
| **Invalid File Type**    | Try to upload TXT/DOCX              | Error toast: "File type not allowed"                   |
| **File Too Large**       | Upload file > 5MB                   | Error toast: "File size exceeds 5MB limit"             |
| **Remove File**          | Upload file → Click remove button   | File disappears from list                              |
| **Multiple Files**       | Upload 3 files with different types | All files appear, each has type selector               |
| **Submit Without Files** | Click "Next" with no files          | Error toast: "Please upload at least one document"     |
| **Next With Files**      | Upload 2-3 files → Click "Next"     | Files submitted, navigate to Step 3                    |

**Test File Examples:**

- License PDF: Create dummy PDF (50KB)
- Insurance Doc: Create dummy PDF (100KB)
- Certificate Images: Create JPG/PNG images (500KB each)

**Post-Submission Verification:**

- Check browser console for API call: `POST /api/contractors/qualifications`
- Files should be multipart/form-data encoded
- Clerk metadata updates: `profileStep: 2`, `qualificationStatus: pending`

---

### **Step 3: Specializations** (`/contractor/step-3-specializations`)

**What to Test:**

- 6 specialization cards display:
  - Plumber (Wrench icon)
  - Electrician (Zap icon)
  - Carpenter (Hammer icon)
  - Painter (Brush icon)
  - Roofer (Home icon)
  - General Repair (Tool icon)
- Cards are clickable and show active state
- Selection counter works (1-5)
- Cannot select more than 5
- Progress bar shows **60%**

**Test Scenarios:**

| Scenario                | Action                                    | Expected                                                 |
| ----------------------- | ----------------------------------------- | -------------------------------------------------------- |
| **Single Selection**    | Click one card                            | Card highlights, selection shows "1/5"                   |
| **Multiple Selections** | Click 3 cards                             | All selected cards show active state, "3/5" displayed    |
| **Maximum Selection**   | Select 5 cards                            | "5/5" shown, remaining cards can't be clicked            |
| **Over-Selection**      | Try to select 6th card                    | Toast error: "Maximum 5 specializations allowed"         |
| **Deselect**            | Click selected card again                 | Card deselects, count decreases                          |
| **No Selection**        | Click "Next" with no selection            | Error toast: "Please select at least one specialization" |
| **Valid Selection**     | Select 2-3 specializations → Click "Next" | Navigate to Step 4                                       |

**Post-Submission Verification:**

- Check browser console for API call: `POST /api/contractors/specializations`
- Request includes array of specialization IDs
- Clerk metadata updates: `profileStep: 3`, `specializations: [...]`

---

### **Step 4: Headshot** (`/contractor/step-4-headshot`)

**What to Test:**

- Upload file input works
- Camera access option available
- Preview displays in circle (profile photo style)
- Tips section shows 4 helpful tips
- File validation works (JPG/PNG, max 5MB)
- Progress bar shows **80%**

**Test Scenarios:**

| Scenario                 | Action                                     | Expected                                       |
| ------------------------ | ------------------------------------------ | ---------------------------------------------- |
| **Upload Valid Image**   | Choose JPG/PNG (< 5MB)                     | Image displays in circular preview             |
| **Invalid File Type**    | Try to upload PDF/TXT                      | Error toast: "Only JPG and PNG images allowed" |
| **File Too Large**       | Upload image > 5MB                         | Error toast: "File size exceeds 5MB"           |
| **Camera Capture**       | Click "Take Photo" → grant permission      | Camera interface appears (if browser allows)   |
| **Change Photo**         | Upload photo → Click "Change" → Upload new | Preview updates with new image                 |
| **Remove Photo**         | Upload photo → Click "Remove"              | Preview clears                                 |
| **Submit Without Photo** | Click "Next" without uploading             | Error toast: "Please upload a headshot"        |
| **Submit With Photo**    | Upload valid image → Click "Next"          | Navigate to Step 5                             |

**Test Image:**

- Self-portrait or professional headshot (200x200px minimum)
- JPG format recommended

**Post-Submission Verification:**

- Check browser console for API call: `POST /api/contractors/headshot`
- Image uploaded as multipart/form-data
- Clerk metadata updates: `profileStep: 4`, `headshotUrl: [fileUrl]`

---

### **Step 5: Payment Setup (Final)** (`/contractor/step-5-payment`)

**What to Test:**

- Form displays all 5 banking fields
- All fields are required (except SWIFT code)
- Security info box displays AES-256 encryption note
- Confirmation checkbox required before submission
- Progress bar shows **100%**
- "🎉 Go Live!" button prominent

**Test Scenarios:**

| Scenario                   | Action                                                          | Expected                                           |
| -------------------------- | --------------------------------------------------------------- | -------------------------------------------------- |
| **Missing Bank Name**      | Leave bank field empty → Click "Go Live"                        | Error toast: "Bank name is required"               |
| **Incomplete Account**     | Fill only name and bank → Click "Go Live"                       | Error toasts for missing account details           |
| **Invalid Routing Number** | Enter "abc" in routing field → Click "Go Live"                  | Error toast: "Routing number must be numeric"      |
| **Checkbox Required**      | Fill all fields but don't check confirmation → Click            | Error toast: "Please confirm your banking details" |
| **Valid All Fields**       | Fill all required fields + check confirmation → Click "Go Live" | Navigate to success page                           |
| **Back Button**            | Click "Back" on form                                            | Navigate to Step 4                                 |

**Test Banking Data:**

```
Bank Name: Demo Bank South Africa
Account Holder: John Smith
Account Number: 1234567890
Routing Number: 000123456
SWIFT Code: DEMOZAZZ (optional)
```

**Post-Submission Verification:**

- Check browser console for API call: `POST /api/contractors/payment-setup`
- Request includes encrypted payment data
- Clerk metadata updates: `profileStep: 5`, `contractorStatus: active`, `goLiveDate: [timestamp]`

---

### **Success Page** (`/contractor/go-live-success`)

**What to Test:**

- Celebration animation displays (🎉, 🚀, ⭐)
- Success message shows "Congratulations! You're Now Live"
- Status badge shows "🟢 LIVE & ACCEPTING BOOKINGS"
- 4-item "What happens now" list displays
- Qualifications status box shows 24-48 hour review notice
- Auto-redirect timer counts down (5 seconds)
- Buttons work and navigate to dashboard

**Test Scenarios:**

| Scenario            | Action                            | Expected                                  |
| ------------------- | --------------------------------- | ----------------------------------------- |
| **Page Loads**      | Complete all 5 steps successfully | Success page displays immediately         |
| **Animations**      | Observe page                      | Bouncing emojis animate smoothly          |
| **Countdown**       | Wait on page                      | "Redirecting in 5 seconds..." counts down |
| **Manual Redirect** | Click "Go to Dashboard Now"       | Navigates to `/contractor-dashboard`      |
| **Dashboard Link**  | Click "View Dashboard" button     | Navigates to `/contractor-dashboard`      |
| **Profile Link**    | Click "View Profile" button       | Navigates to `/profile`                   |

**Post-Submission Verification:**

- Contractor status updated to "active" in backend
- User can now appear in homeowner search results
- Contractor dashboard shows "Active" status
- Notifications enabled for incoming bookings

---

## Full End-to-End Testing Checklist

- [ ] **Landing Page** → Click "Become a Contractor"
- [ ] **Contractor Signup** → Redirects to Step 1 after signup
- [ ] **Step 1 Profile** → Fill form, validate, go to Step 2
- [ ] **Step 2 Qualifications** → Upload documents, go to Step 3
- [ ] **Step 3 Specializations** → Select 2-3 trades, go to Step 4
- [ ] **Step 4 Headshot** → Upload photo, go to Step 5
- [ ] **Step 5 Payment** → Fill banking details, go to Success
- [ ] **Success Page** → Shows confirmation, can navigate to dashboard
- [ ] **Back Navigation** → Test back button on each page returns to previous step
- [ ] **Error Handling** → Test invalid inputs on each page
- [ ] **Progress Indicators** → Each page shows correct percentage (20%, 40%, 60%, 80%, 100%)
- [ ] **Loading States** → Buttons show spinners during submission
- [ ] **Toast Notifications** → Success and error messages display correctly
- [ ] **Clerk Metadata** → Each step updates user metadata (check Clerk Dashboard)
- [ ] **Responsive Design** → Test on mobile (< 600px width)

---

## Browser DevTools Testing

### Console Checks

1. **API Calls:**

   ```javascript
   // Open DevTools → Network tab
   // Complete each step and observe:
   console.log("POST /api/contractors/profile");
   console.log("POST /api/contractors/qualifications");
   console.log("POST /api/contractors/specializations");
   console.log("POST /api/contractors/headshot");
   console.log("POST /api/contractors/payment-setup");
   ```

2. **Clerk Metadata Updates:**

   ```javascript
   // In DevTools Console:
   import { useUser } from "@clerk/clerk-react";
   const { user } = useUser();
   console.log(user?.publicMetadata);
   // Should show:
   // {
   //   role: "contractor",
   //   profileStep: 1-5,
   //   contractorStatus: "active"
   // }
   ```

3. **Local Storage:**
   - Application → Storage → Local Storage (check for any contractor form state)
   - Session Storage (check for temporary data)

### Performance Checks

1. **Page Load Time:** Each page should load < 2 seconds
2. **Form Input Responsiveness:** No lag when typing
3. **File Upload:** Should handle files up to 5MB smoothly
4. **Image Preview:** Should render immediately after selection

---

## Backend API Testing (Optional)

If backend is running, verify these endpoints:

### Test with curl/Postman:

```bash
# Step 1: Profile
curl -X POST http://localhost:3000/api/contractors/profile \
  -H "Content-Type: application/json" \
  -d '{
    "fullName": "John Smith",
    "age": 35,
    "phone": "+27823456789",
    "yearsExperience": 12,
    "bio": "Expert plumber"
  }'

# Step 2: Qualifications
curl -X POST http://localhost:3000/api/contractors/qualifications \
  -F "documents=@license.pdf" \
  -F "documentType=license"

# Step 3: Specializations
curl -X POST http://localhost:3000/api/contractors/specializations \
  -H "Content-Type: application/json" \
  -d '{
    "specializations": ["plumber", "general_repair"]
  }'

# Step 4: Headshot
curl -X POST http://localhost:3000/api/contractors/headshot \
  -F "headshot=@photo.jpg"

# Step 5: Payment
curl -X POST http://localhost:3000/api/contractors/payment-setup \
  -H "Content-Type: application/json" \
  -d '{
    "bankName": "Demo Bank",
    "accountHolder": "John Smith",
    "accountNumber": "1234567890",
    "routingNumber": "000123456"
  }'
```

---

## Troubleshooting

### Common Issues:

| Issue                       | Solution                                                           |
| --------------------------- | ------------------------------------------------------------------ |
| Blank page on Step 1        | Check if imports are correct in App.tsx, verify no TS errors       |
| Form not submitting         | Check browser console for errors, verify API endpoints exist       |
| Files not uploading         | Ensure backend accepts multipart/form-data, check file size limits |
| Clerk metadata not updating | Verify Clerk API key is correct, check user permissions            |
| Redirect not working        | Check React Router setup, verify useNavigate() is imported         |
| Styling issues              | Clear browser cache, rebuild Tailwind CSS                          |
| Image preview not showing   | Check FileReader API support, verify image format                  |

### Debug Tips:

1. **Enable verbose logging:**

   ```tsx
   // Add to component
   console.log("Step 1 loaded", formData);
   ```

2. **Check Network tab:**
   - Verify all API calls are hitting correct endpoints
   - Check response status codes (200 = success)
   - Look for error messages in response body

3. **Use Clerk Dashboard:**
   - Users section → View user details
   - Check "User Metadata" for step tracking
   - Verify public and private metadata updates

4. **Mobile Testing:**
   ```bash
   # Test responsive design
   - Chrome DevTools → Device toolbar
   - Test on iPhone SE (375px width)
   - Tap test all buttons and file uploads
   ```

---

## Next Steps After Testing

1. **Backend Integration:**
   - Verify all 5 API endpoints are implemented
   - Test with real database writes
   - Add email notifications for each step

2. **Admin Dashboard:**
   - Create qualification review page
   - Show pending contractors awaiting verification
   - Add approve/reject buttons

3. **Contractor Dashboard:**
   - Show "Active" status after completion
   - Display available bookings
   - Show earnings dashboard

4. **Email Notifications:**
   - Send confirmation email after each step
   - Send "Go Live" celebration email
   - Send "Under Review" notification for qualifications

5. **Analytics:**
   - Track completion rate at each step
   - Monitor drop-off points
   - Analyze time to complete workflow

---

## Routes Quick Reference

```
/contractor-signup          → Initial signup page (redirects to step-1)
/contractor/step-1-profile  → Personal information
/contractor/step-2-qualifications → Document upload
/contractor/step-3-specializations → Trade selection
/contractor/step-4-headshot → Photo upload
/contractor/step-5-payment  → Banking details
/contractor/go-live-success → Success message & redirect
```

---

**Last Updated:** After onboarding implementation
**Status:** ✅ All pages implemented and ready for testing
**Next Action:** Run end-to-end test and verify all 5 steps work seamlessly
