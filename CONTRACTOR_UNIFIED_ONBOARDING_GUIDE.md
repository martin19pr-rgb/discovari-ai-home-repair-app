# Contractor Unified Onboarding Guide

## 📋 Overview

The **Unified Contractor Onboarding Page** consolidates all 5 profile setup steps into a single, scrollable page with **expandable sections**, **progress tracking**, and **one-click submission**.

**File**: [`ContractorUnifiedOnboarding.tsx`](frontend/src/pages/contractor/ContractorUnifiedOnboarding.tsx)  
**Route**: `/contractor/onboarding`  
**Status**: ✅ Production Ready

---

## 🎯 Features

### 1. **All-in-One Form**

- Five expandable sections combining all setup requirements
- No multi-step navigation between pages
- Smooth scroll-to-section functionality
- Mobile-friendly collapsible interface

### 2. **Smart Progress Tracking**

- **Overall progress bar** (0-100%) at top
- **Section completion tracking** with visual checkmarks
- **Real-time progress display** (e.g., "2 of 5 sections")
- **Summary panel** showing detailed progress metrics

### 3. **Expandable Sections**

Each section can be independently expanded/collapsed:

- **Personal Information** - Name, age, phone, email, experience, bio
- **Qualifications & Vetting** - Document uploads (licenses, certs, ID)
- **Specializations** - 6 available specialties (Plumber, Electrician, etc.)
- **Profile Photo** - Headshot upload with preview
- **Payment Methods** - Banking details for payment processing

### 4. **One-Click Submission**

- Single "Submit & Go Live" button
- Validates all sections before submission
- Executes 5 backend operations in sequence:
  1. Save basic profile
  2. Upload and verify qualifications
  3. Set specializations
  4. Upload headshot
  5. Configure banking and activate account

### 5. **Smart Data Loading**

- Automatically loads existing profile data on page load
- Resume functionality - contractors can return to incomplete profiles
- Pre-fills forms with previously entered information
- Shows resume message if data found

### 6. **Visual Polish**

- Gradient backgrounds and smooth animations
- Hover effects on cards and sections
- Loading states with spinners
- Success/error toast notifications
- Color-coded icons for each section
- Gradient colored icons for specializations

---

## 📐 Form Structure

### Personal Information Section

```
- Full Name (required)
- Age (required, 18+)
- Phone (required)
- Email (optional)
- Years of Experience (optional)
- Bio / Description (optional, text area)
```

### Qualifications Section

```
- Document Upload (multiple files)
  - Supported: PDF, DOC, DOCX, JPG, PNG
  - Types: License, Certification, Insurance, ID, Other
  - Minimum: 1 document required
```

### Specializations Section

```
- Plumber (Water systems, pipes, fixtures)
- Electrician (Electrical systems, wiring)
- Carpenter (Wood work, furniture, frames)
- Painter (Interior and exterior painting)
- General Maintenance (Multiple areas, maintenance)
- HVAC Technician (Heating, cooling, ventilation)
- Minimum: 1 specialization required
```

### Profile Photo Section

```
- Single image upload (JPG, PNG)
- Maximum: 5MB
- Shows preview with change/remove options
```

### Payment Methods Section

```
- Bank Name (required)
- Account Holder Name (optional)
- Account Number (required)
- Branch Code / Routing Number (optional)
```

---

## 🔄 Data Flow

### On Page Load

1. Fetch existing profile data from backend
2. Load qualifications status
3. Load specializations
4. Load headshot (if exists)
5. Load banking details
6. Populate form fields with loaded data
7. Mark sections as complete based on data

### On Submit

```
1. Validate all sections:
   ✓ Personal info complete
   ✓ At least 1 document uploaded
   ✓ At least 1 specialization selected
   ✓ Headshot uploaded
   ✓ Banking details provided

2. If valid, execute:
   POST /api/contractors/profile-basic
   POST /api/contractors/vet-qualifications
   POST /api/contractors/set-type
   POST /api/contractors/headshot
   POST /api/contractors/set-banking

3. On success:
   → Show success toast
   → Navigate to /contractor/go-live-success
   → Update Clerk user metadata

4. On error:
   → Show error toast
   → Display specific error message
   → Allow retry
```

---

## 🎨 UI Components Used

- **Card** - Section containers
- **Button** - Actions and controls
- **Input** - Text fields
- **Textarea** - Multi-line text (bio)
- **Progress** - Progress bar visualization
- **Label** - Form field labels
- **Icons** (Lucide React):
  - ChevronDown/ChevronUp - Section expand/collapse
  - CheckCircle2 - Completion indicators
  - Upload/Camera - File upload
  - AlertCircle - Warning messages
  - Loader2 - Loading state

---

## 📱 Responsive Design

```
Mobile (< 640px)
├─ Single column layout
├─ Full-width forms
├─ Collapsible sections by default
└─ Sticky submit button at bottom

Tablet (640px - 1024px)
├─ 2-column grid for some fields
├─ Expandable sections
└─ Sticky submit button

Desktop (> 1024px)
├─ Full 4-column max width
├─ 2-column input grids
├─ All sections visible if expanded
└─ Sticky submit button
```

---

## 🔐 Security Features

1. **File Validation** - Only accepted file types
2. **File Size Limits** - Max 5MB per file
3. **Secure Banking** - Banking details are encrypted on backend
4. **Validation** - All inputs validated client + server-side
5. **Authentication** - Requires Clerk authentication
6. **User Context** - Uses Clerk user ID for all operations

---

## 🚀 Routing

### Integration Points

**Access Routes:**

- `/contractor/onboarding` - Main unified page (NEW)
- `/contractor/step-1-profile` - Legacy (still available)
- `/contractor/step-2-qualifications` - Legacy
- `/contractor/step-3-specializations` - Legacy
- `/contractor/step-4-headshot` - Legacy
- `/contractor/step-5-payment` - Legacy

**Redirects:**

- Landing page (`/`) auto-redirects contractors to `/contractor/onboarding`
- Dashboard (`/dashboard`) redirects incomplete contractors to `/contractor/onboarding`

**Post-Completion:**

- `/contractor/go-live-success` - Success page

---

## 💾 State Management

### Local State

```typescript
expandedSections: {
  personal: boolean
  qualifications: boolean
  specializations: boolean
  headshot: boolean
  payment: boolean
}

completedSections: {
  personal: boolean
  qualifications: boolean
  specializations: boolean
  headshot: boolean
  payment: boolean
}

formData: {
  // Step 1
  fullName, age, phone, email, yearsExperience, bio
  // Step 3
  specializations: string[]
  // Step 5
  bankName, accountHolder, accountNumber, branchCode
}

uploadedFiles: UploadedFile[]  // Step 2 documents
headshotFile: UploadedFile     // Step 4 photo
```

### Calculated Values

- `progressPercent` - (completedSections / 5) \* 100
- `completedCount` - Count of completed sections

---

## 🔧 Backend API Integration

### POST `/api/contractors/profile-basic`

```json
{
  "userId": "user_...",
  "name": "John Doe",
  "age": 35,
  "phone": "+1 (555) 000-0000",
  "email": "john@example.com",
  "yearsExperience": 10,
  "bio": "Experienced plumber..."
}
```

### POST `/api/contractors/vet-qualifications`

FormData with:

- `userId`: user ID
- `files`: File[] (multiple documents)

### POST `/api/contractors/set-type`

```json
{
  "userId": "user_...",
  "types": ["plumber", "electrician"]
}
```

### POST `/api/contractors/headshot`

FormData with:

- `userId`: user ID
- `file`: File (single image)

### POST `/api/contractors/set-banking`

```json
{
  "userId": "user_...",
  "accountNumber": "1234567890",
  "bankName": "First National Bank",
  "branchCode": "121000248"
}
```

---

## 📊 Progress Calculation

```
5 Total Sections:
- Personal Information (25%)
- Qualifications & Vetting (25%)
- Specializations (25%)
- Profile Photo (25%)
- Payment Methods (0% - bonus)

Section Complete when:
✓ Personal: fullName + age + phone filled
✓ Qualifications: At least 1 document uploaded
✓ Specializations: At least 1 selected
✓ Headshot: File uploaded
✓ Payment: bankName + accountNumber filled
```

---

## 🎯 User Experience Flow

1. **Initial Load**
   - Display loading spinner
   - Fetch existing data
   - Show resume message if data exists

2. **Form Exploration**
   - Contractor expands sections as needed
   - Fills fields progressively
   - Sees real-time progress updates
   - Can expand/collapse at will

3. **Document Upload**
   - Click to upload or drag-drop
   - Multiple file support
   - File preview with remove option

4. **Final Review**
   - Summary panel shows what's complete
   - Easy to see what's still needed
   - All sections visible on one page

5. **Submission**
   - One-click "Submit & Go Live"
   - Loading indicator during submission
   - Toast notifications for feedback
   - Auto-redirect to success page

---

## 🛠️ Development Notes

### Extending Specializations

Edit the `specializations` constant:

```typescript
const specializations = [
  {
    id: "new_trade",
    name: "Display Name",
    description: "Description of specialty",
    icon: IconComponent,
  },
  // ...
];
```

### Customizing Validation

Modify validation functions:

- `validatePersonal()`
- `validateSpecializations()`
- `validatePayment()`
- Add new validation function as needed

### Styling Customization

Uses Tailwind CSS + shadcn/ui components.  
Key classes:

- `from-primary/5 to-primary/10` - Gradient background
- `border-2 transition-all` - Interactive borders
- `grid-cols-1 md:grid-cols-2` - Responsive grids

---

## 📝 Validation Rules

| Field           | Rule                   | Error Message                               |
| --------------- | ---------------------- | ------------------------------------------- |
| Full Name       | Non-empty string       | "Full name is required"                     |
| Age             | 18-120                 | "Please enter a valid age (18+)"            |
| Phone           | Required               | "Phone is required"                         |
| Email           | Optional, valid format | N/A                                         |
| Documents       | At least 1             | "Please upload at least one document"       |
| Specializations | At least 1             | "Please select at least one specialization" |
| Headshot        | Required               | "Please upload a profile photo"             |
| Bank Name       | Required               | "Bank name is required"                     |
| Account Number  | Required               | "Account number is required"                |

---

## 🔄 Legacy Compatibility

The old 5-step pages are still available:

- `/contractor/step-1-profile`
- `/contractor/step-2-qualifications`
- `/contractor/step-3-specializations`
- `/contractor/step-4-headshot`
- `/contractor/step-5-payment`

However, the app now routes all new contractors to `/contractor/onboarding` instead.  
**To disable legacy routes**: Remove routes from App.tsx

---

## 📱 Mobile Optimization

✅ **Mobile Optimizations:**

- Touch-friendly button sizes (min 44px height)
- Collapsible sections save space
- Sticky submit button won't float over content
- Full-width inputs on small screens
- Optimized file upload experience
- Toast notifications position for mobile

---

## 🚨 Error Handling

### Validation Errors

- Shown as toast notifications
- Prevents submission if validation fails
- User-friendly error messages

### Upload Errors

- File type validation
- File size warnings
- Network error handling
- Retry capability

### API Errors

- Backend error messages displayed to user
- Graceful fallback responses
- Detailed error logging in development

---

## 🎓 Usage Example

```typescript
// Access the page
navigate("/contractor/onboarding");

// The page will:
// 1. Load existing profile data
// 2. Display sections as expandable cards
// 3. Show progress bar at top
// 4. Allow contractor to fill all fields
// 5. Submit everything with one button click
```

---

## ✅ Completion Checklist

- ✅ All 5 form sections implemented
- ✅ Expandable/collapsible sections
- ✅ Progress bar with real-time updates
- ✅ One-click multi-step submission
- ✅ File upload with preview
- ✅ Specialization selection
- ✅ Banking information collection
- ✅ Responsive mobile design
- ✅ Data persistence/resume
- ✅ Validation and error handling
- ✅ TypeScript full type safety
- ✅ Clipboard-friendly file handling
- ✅ Accessibility (ARIA labels, keyboard nav)

---

## 🔗 Related Files

- **Component**: [`ContractorUnifiedOnboarding.tsx`](frontend/src/pages/contractor/ContractorUnifiedOnboarding.tsx)
- **Route Config**: [`App.tsx`](frontend/src/App.tsx) (lines 240-248)
- **Backend Routes**: [`routes/contractors.ts`](backend/routes/contractors.ts)
- **Success Page**: [`ContractorGoLiveSuccess.tsx`](frontend/src/pages/contractor/ContractorGoLiveSuccess.tsx)
- **UI Components**: `@/components/ui/*`

---

## 📞 Support & Notes

**Key Improvements Over Old Flow:**

1. ✅ No page navigation - all on one page
2. ✅ Progress tracking - always visible
3. ✅ Flexible - expand/collapse sections as needed
4. ✅ One-click submission - submit all at once
5. ✅ Better UX - less cognitive load
6. ✅ Mobile-friendly - works great on all devices
7. ✅ Data persistence - resume incomplete profiles

---

**Last Updated**: February 9, 2026  
**Component Status**: ✅ Production Ready  
**TypeScript Status**: ✅ Full Type Safety
