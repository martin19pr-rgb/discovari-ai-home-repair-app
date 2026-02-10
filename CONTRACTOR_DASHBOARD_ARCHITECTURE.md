# Contractor Dashboard - Architecture & Flow Diagram

## System Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         DISCOVARI AI - CONTRACTOR PATH                      │
└─────────────────────────────────────────────────────────────────────────────┘

PHASE 1: SIGNUP & AUTHENTICATION
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    ┌──────────────┐
    │  Landing     │
    │  Page        │
    └──────┬───────┘
           │ "Sign Up as Contractor"
           ▼
    ┌──────────────────────┐
    │ ContractorSignup.tsx │
    │ (Email/Password)     │
    └──────┬───────────────┘
           │ Navigate to onboarding
           ▼

PHASE 2: PROFILE SETUP (Onboarding)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    ┌──────────────────────────────────────────┐
    │ ContractorUnifiedOnboarding.tsx          │
    │ (5 Expandable Sections)                  │
    │                                          │
    │ ✓ Step 1: Personal Info                  │
    │ ✓ Step 2: Qualifications                 │
    │ ✓ Step 3: Specializations                │
    │ ✓ Step 4: Photo Upload                   │
    │ ✓ Step 5: Banking Info                   │
    │                                          │
    │ Atomic API Submit → All 5 endpoints      │
    └──────┬───────────────────────────────────┘
           │ Profile complete!
           │ profileStep = 5
           ▼

PHASE 3: GO LIVE SUCCESS
━━━━━━━━━━━━━━━━━━━━━━━
    ┌──────────────────────────────────┐
    │ ContractorGoLiveSuccess.tsx      │
    │                                  │
    │ 🎉 Congratulations!              │
    │ You're now LIVE & ACCEPTING      │
    │                                  │
    │ [Go to Dashboard Now] ◄── BUTTON │
    │ or wait 5 seconds...             │
    │ (automatic redirect)             │
    └──────┬────────────────────────────┘
           │ Navigate to /contractor-dashboard
           ▼

PHASE 4: CONTRACTOR DASHBOARD ⭐ (YOU ARE HERE)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    ┌────────────────────────────────────────────────────────────┐
    │ ContractorDashboard.tsx (Protected Route)                 │
    │                                                            │
    │ Route: /contractor-dashboard                             │
    │ Auth: Clerk (useAuth, useUser)                           │
    │                                                            │
    │ ┌──────────────────────────────────────────────────────┐ │
    │ │ HEADER                                               │ │
    │ │  "Contractor Dashboard"              [Settings] ⚙️    │ │
    │ └──────────────────────────────────────────────────────┘ │
    │                                                            │
    │ ┌──────────────────────────────────────────────────────┐ │
    │ │ STATS ROW                                            │ │
    │ │  Active Jobs │ Completed │ Wallet Balance │ Earnings │ │
    │ │     (4)      │    (12)    │   R 5,234.50   │ R 8,950  │ │
    │ └──────────────────────────────────────────────────────┘ │
    │                                                            │
    │ ┌──────────────────────────────────────────────────────┐ │
    │ │ ALERTS (Conditional)                                 │ │
    │ │ 🟠 You have 2 complaint(s) - Please review...        │ │
    │ │ 🔵 Auto-accept is enabled - Matching bookings auto.. │ │
    │ └──────────────────────────────────────────────────────┘ │
    │                                                            │
    │ ┌──────────────────────────────────────────────────────┐ │
    │ │ TABS                                                 │ │
    │ │ [Bookings] [Jobs] [Complaints] [Payments] [Wallet] │ │
    │ │ [History]                                            │ │
    │ └──────────────────────────────────────────────────────┘ │
    │                                                            │
    │ ┌──────────────────────────────────────────────────────┐ │
    │ │ TAB CONTENT (Dynamic)                                │ │
    │ │                                                      │ │
    │ │ Booking Content:                                    │ │
    │ │ [Card] Homeowner Job | Accept | Decline            │ │
    │ │                                                      │ │
    │ │ Jobs Content:                                       │ │
    │ │ [Card] Job Type | Progress Bar | Mark Complete      │ │
    │ │                                                      │ │
    │ │ Complaints Content:                                 │ │
    │ │ [Card] Issue | Resolved | Issue Refund             │ │
    │ │                                                      │ │
    │ │ Payments Content:                                   │ │
    │ │ [Card] Homeowner | Amount | Status | Invoice        │ │
    │ │                                                      │ │
    │ │ Wallet Content:                                     │ │
    │ │ [Card] Balance | Request Withdrawal                 │ │
    │ │ Withdrawal History List                             │ │
    │ │                                                      │ │
    │ │ History Content:                                    │ │
    │ │ Completed Jobs List | Amount | Date                 │ │
    │ └──────────────────────────────────────────────────────┘ │
    └────────────────────────────────────────────────────────────┘
```

---

## Data Flow Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         FRONTEND (React)                        │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ContractorDashboard Component State:                          │
│  ┌─────────────────────────────────────────────────────────┐  │
│  │ useState:                                               │  │
│  │  - bookings: Booking[]                                  │  │
│  │  - jobs: Job[]                                          │  │
│  │  - complaints: Complaint[]                              │  │
│  │  - payments: Payment[]                                  │  │
│  │  - wallet: WalletInfo                                   │  │
│  │  - autoSettings: AutoSettings                           │  │
│  │  - loading: boolean                                     │  │
│  │                                                         │  │
│  │ useEffect:                                              │  │
│  │  - Fetch all data on component mount                    │  │
│  │  - Subscribe to real-time updates (optional)            │  │
│  └─────────────────────────────────────────────────────────┘  │
│                                                                 │
│  Handlers:                                                      │
│  ┌─────────────────────────────────────────────────────────┐  │
│  │ handleAcceptBooking(bookingId)                          │  │
│  │ handleDeclineBooking(bookingId)                         │  │
│  │ handleUpdateJobStatus(jobId, newStatus)                │  │
│  │ handleResolveComplaint(complaintId, resolution)         │  │
│  │ handleSaveAutoSettings(settings)                        │  │
│  │ handleRequestWithdrawal(amount)                         │  │
│  └─────────────────────────────────────────────────────────┘  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
                            ↕️  API Calls
┌─────────────────────────────────────────────────────────────────┐
│                      BACKEND (Node.js/Express)                  │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  API Endpoints:                                                 │
│  ┌─────────────────────────────────────────────────────────┐  │
│  │ GET    /api/bookings?contractorId={id}                 │  │
│  │ POST   /api/bookings/{id}/accept                       │  │
│  │ POST   /api/bookings/{id}/decline                      │  │
│  │                                                         │  │
│  │ GET    /api/jobs?contractorId={id}                     │  │
│  │ PUT    /api/jobs/{id}/status                           │  │
│  │ PUT    /api/jobs/{id}/progress                         │  │
│  │                                                         │  │
│  │ GET    /api/complaints?contractorId={id}               │  │
│  │ PUT    /api/complaints/{id}/resolve                    │  │
│  │                                                         │  │
│  │ GET    /api/payments?contractorId={id}                 │  │
│  │                                                         │  │
│  │ GET    /api/wallet/{contractorId}                      │  │
│  │ POST   /api/wallet/{contractorId}/withdrawal           │  │
│  │ GET    /api/wallet/{contractorId}/withdrawals          │  │
│  │                                                         │  │
│  │ GET    /api/contractors/{id}/auto-settings             │  │
│  │ PUT    /api/contractors/{id}/auto-settings             │  │
│  └─────────────────────────────────────────────────────────┘  │
│                                                                 │
│  Business Logic:                                                │
│  - Auto-accept validation against settings                      │
│  - Job status state transitions                                 │
│  - Complaint resolution & refund processing                     │
│  - Payment calculation                                          │
│  - Wallet balance updates                                       │
│  - Withdrawal request handling                                  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
                            ↕️  Database Queries
┌─────────────────────────────────────────────────────────────────┐
│                     DATABASE (Supabase/PostgreSQL)              │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Tables:                                                        │
│  ├─ contractors (id, userId, email, phone, bio, rating...)     │
│  ├─ bookings (id, contractorId, homeownerId, status...)         │
│  ├─ jobs (id, bookingId, contractorId, status, progress...)     │
│  ├─ complaints (id, jobId, contractorId, status, refund...)     │
│  ├─ payments (id, jobId, contractorId, amount, status...)       │
│  ├─ wallet (id, contractorId, balance, totalEarnings...)        │
│  ├─ auto_settings (id, contractorId, minRating, maxJobs...)     │
│  └─ withdrawals (id, contractorId, amount, status, date...)     │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## Component Hierarchy

```
App.tsx
│
├─ Header Component
│  └─ UserButton (Clerk)
│
├─ Routes
│  │
│  ├─ / (Landing Page)
│  │
│  ├─ /contractor/signup (ContractorSignup)
│  │
│  ├─ /contractor/onboarding (ContractorUnifiedOnboarding) ✅
│  │  ├─ Step 1: Personal Info
│  │  ├─ Step 2: Qualifications
│  │  ├─ Step 3: Specializations
│  │  ├─ Step 4: Photo
│  │  └─ Step 5: Banking
│  │
│  ├─ /contractor/go-live-success (ContractorGoLiveSuccess) ✅
│  │  ├─ Success Message
│  │  ├─ Status Card
│  │  ├─ What's Next List
│  │  ├─ [Go to Dashboard Now] Button ⭐
│  │  ├─ [View Dashboard] Button
│  │  └─ Countdown Timer (5 seconds)
│  │
│  └─ /contractor-dashboard (ContractorDashboard) ⭐ MAIN
│     ├─ Header
│     │  └─ [Settings] ⚙️ Button
│     │     └─ Auto-Settings Dialog
│     │        ├─ Auto-accept Toggle
│     │        ├─ Min Rating Dropdown
│     │        ├─ Max Jobs Dropdown
│     │        ├─ Out of Area Toggle
│     │        ├─ Max Distance Dropdown
│     │        └─ [Save Settings] Button
│     │
│     ├─ Stats Cards Row
│     │  ├─ Active Jobs Card
│     │  ├─ Completed Card
│     │  ├─ Wallet Balance Card
│     │  └─ This Month Card
│     │
│     ├─ Alert Banners (Conditional)
│     │  ├─ Complaints Alert (Orange)
│     │  └─ Auto-accept Alert (Blue)
│     │
│     └─ Tabs Navigation
│        ├─ Bookings Tab
│        │  └─ Booking Cards List
│        │     ├─ Homeowner Info
│        │     ├─ Job Details
│        │     ├─ [Accept] Button
│        │     └─ [Decline] Button
│        │
│        ├─ Jobs Tab
│        │  └─ Job Cards List
│        │     ├─ Job Details
│        │     ├─ Progress Bar
│        │     ├─ [Mark Complete] Button
│        │     └─ [Issues?] Button
│        │        └─ Status Change Dialog
│        │
│        ├─ Complaints Tab
│        │  └─ Complaint Cards List
│        │     ├─ Complaint Details
│        │     ├─ [Resolved] Button
│        │     └─ [Issue Refund] Button
│        │        └─ Refund Amount Dialog
│        │
│        ├─ Payments Tab
│        │  └─ Payment Cards List
│        │     ├─ Payment Details
│        │     ├─ Status Badge
│        │     └─ [Download Invoice] Link
│        │
│        ├─ Wallet Tab
│        │  ├─ Balance Card (Green)
│        │  │  ├─ Balance Amount
│        │  │  └─ [Request Withdrawal] Button
│        │  ├─ Earnings Summary Card
│        │  │  ├─ Total Earnings
│        │  │  ├─ Pending Payments
│        │  │  └─ Available Balance
│        │  └─ Withdrawal History Card
│        │     └─ Withdrawal Items List
│        │
│        └─ History Tab
│           └─ Completed Jobs List
│              └─ Job Items with Details

Where:
  ✅ = Already implemented/configured
  ⭐ = User request focus point
```

---

## Routing Flow

```
ROUTING MAP:
════════════════════════════════════════════════════════════════

1. NEW CONTRACTOR:
   / (Landing)
   ↓ Sign Up → Navigate
   /contractor/signup
   ↓ Complete → POST to API
   → Sets role="contractor" in Clerk metadata
   → Navigate to onboarding

2. ONBOARDING FLOW:
   /contractor/onboarding (ContractorUnifiedOnboarding)
   ↓ Complete all 5 steps → Atomic API call
   → Sets profileStep=5 in Clerk metadata
   → Automatic navigate to success page

3. GO LIVE:
   /contractor/go-live-success (ContractorGoLiveSuccess)
   ↓ Click "Go to Dashboard" OR wait 5 seconds
   → Navigate to /contractor-dashboard

4. MAIN DASHBOARD:
   /contractor-dashboard (ContractorDashboard) ⭐
   ↓ All work management happens here
   ├─ View/manage bookings
   ├─ Track job progress
   ├─ Handle complaints
   ├─ View payments
   ├─ Manage wallet
   ├─ Configure auto-settings
   └─ Update profile links

PROTECTED ROUTES:
════════════════════════════════════════════════════════════════
All contractor routes require:
  - User authenticated via Clerk
  - ProtectedRoute component wrapping
  - Proper role set in publicMetadata

If not signed in:
  ↓ Redirected to "/"

If contractor with profileStep < 5:
  ↓ Redirected to "/contractor/onboarding"

If contractor with profileStep = 5:
  ↓ Allowed to "/contractor-dashboard"
```

---

## Data Models & Relationships

```
DATABASE SCHEMA:
════════════════════════════════════════════════════════════════

CONTRACTORS TABLE:
┌──────────────────────────────────────────┐
│ id (PK)                                  │
│ userId (FK from Clerk)                   │
│ email                                    │
│ firstName, lastName                      │
│ specializations (text[])                 │
│ qualifications (text[])                  │
│ profilePhoto (URL)                       │
│ bankingInfo (encrypted)                  │
│ rating (decimal)                         │
│ completedJobs (integer)                  │
│ updatedAt, createdAt                     │
└──────────────────────────────────────────┘

BOOKINGS TABLE:
┌──────────────────────────────────────────┐
│ id (PK)                                  │
│ homeownerId (FK)                         │
│ contractorId (FK) ◄── joins CONTRACTORS  │
│ jobType                                  │
│ description                              │
│ address                                  │
│ jobDate                                  │
│ estimatedAmount                          │
│ status (requested|accepted|declined)     │
│ createdAt, updatedAt                     │
└──────────────────────────────────────────┘
           │
           └──► JOBS (when accepted)

JOBS TABLE:
┌──────────────────────────────────────────┐
│ id (PK)                                  │
│ bookingId (FK) ◄── joins BOOKINGS        │
│ contractorId (FK) ◄── joins CONTRACTORS  │
│ status (pending|in_progress|completed)   │
│ progress (0-100)                         │
│ amount                                   │
│ startDate                                │
│ estimatedCompletionDate                  │
│ completionDate (nullable)                │
│ createdAt, updatedAt                     │
└──────────────────────────────────────────┘
           │
           ├──► COMPLAINTS
           └──► PAYMENTS

COMPLAINTS TABLE:
┌──────────────────────────────────────────┐
│ id (PK)                                  │
│ jobId (FK) ◄── joins JOBS                │
│ contractorId (FK) ◄── joins CONTRACTORS  │
│ homeownerId (FK)                         │
│ description                              │
│ status (open|acknowledged|resolved)      │
│ refundIssued (boolean)                   │
│ refundAmount (decimal, nullable)         │
│ createdAt, updatedAt                     │
└──────────────────────────────────────────┘

PAYMENTS TABLE:
┌──────────────────────────────────────────┐
│ id (PK)                                  │
│ jobId (FK) ◄── joins JOBS                │
│ contractorId (FK) ◄── joins CONTRACTORS  │
│ homeownerId (FK)                         │
│ amount                                   │
│ status (pending|completed|refunded)      │
│ paymentMethod                            │
│ transactionId                            │
│ invoiceUrl (nullable)                    │
│ paidDate (nullable)                      │
│ createdAt, updatedAt                     │
└──────────────────────────────────────────┘

WALLET TABLE:
┌──────────────────────────────────────────┐
│ id (PK)                                  │
│ contractorId (FK) ◄── joins CONTRACTORS  │
│ balance (decimal)                        │
│ totalEarnings (decimal)                  │
│ pendingPayments (decimal)                │
│ updatedAt                                │
└──────────────────────────────────────────┘
           │
           └──► WITHDRAWALS

WITHDRAWALS TABLE:
┌──────────────────────────────────────────┐
│ id (PK)                                  │
│ walletId (FK) ◄── joins WALLET           │
│ contractorId (FK) ◄── joins CONTRACTORS  │
│ amount                                   │
│ status (pending|completed|failed)        │
│ bankAccount (encrypted)                  │
│ requestedDate                            │
│ processedDate (nullable)                 │
│ transactionId (nullable)                 │
│ createdAt, updatedAt                     │
└──────────────────────────────────────────┘

AUTO_SETTINGS TABLE:
┌──────────────────────────────────────────┐
│ id (PK)                                  │
│ contractorId (FK) ◄── joins CONTRACTORS  │
│ autoAcceptEnabled (boolean)              │
│ minRating (decimal)                      │
│ maxConcurrentJobs (integer)              │
│ acceptedJobTypes (text[])                │
│ autoDeclineOutOfArea (boolean)           │
│ maxDistance (integer, km)                │
│ updatedAt                                │
└──────────────────────────────────────────┘
```

---

## State Management Flow

```
REACT STATE (Component Level):
══════════════════════════════════════════════════════════════

ContractorDashboard.tsx State:

useState<Booking[]>
  ↑
  ├─ fetchDashboardData() → GET /api/bookings
  ├─ handleAcceptBooking() → POST /api/bookings/{id}/accept
  ├─ handleDeclineBooking() → POST /api/bookings/{id}/decline
  └─ Displayed in: Bookings Tab

useState<Job[]>
  ↑
  ├─ fetchDashboardData() → GET /api/jobs
  ├─ handleUpdateJobStatus() → PUT /api/jobs/{id}/status
  └─ Displayed in: Jobs Tab

useState<Complaint[]>
  ↑
  ├─ fetchDashboardData() → GET /api/complaints
  ├─ handleResolveComplaint() → PUT /api/complaints/{id}/resolve
  └─ Displayed in: Complaints Tab

useState<Payment[]>
  ↑
  ├─ fetchDashboardData() → GET /api/payments
  └─ Displayed in: Payments Tab

useState<WalletInfo>
  ↑
  ├─ fetchDashboardData() → GET /api/wallet/{id}
  ├─ handleRequestWithdrawal() → POST /api/wallet/{id}/withdrawal
  └─ Displayed in: Wallet Tab

useState<AutoSettings>
  ↑
  ├─ fetchDashboardData() → GET /api/contractors/{id}/auto-settings
  ├─ handleSaveAutoSettings() → PUT /api/contractors/{id}/auto-settings
  └─ Displayed in: Settings Dialog

useState<boolean> (loading)
  ↑
  └─ Displayed as: Loading spinners, text, skeleton screens

useEffect Hook:
  ├─ Triggers on component mount: [contractorId]
  └─ Calls: fetchDashboardData()
```

---

## Request/Response Cycle Example

```
USER CLICKS "ACCEPT BOOKING":
═══════════════════════════════════════════════════════════════

Frontend:
┌─────────────────────────────────────────┐
│ onClick → handleAcceptBooking(bookingId) │
└────────────┬────────────────────────────┘
             │
             ▼
┌─────────────────────────────────────────────────────────────┐
│ POST /api/bookings/{bookingId}/accept                       │
│ Headers: { "Content-Type": "application/json" }             │
│ Body: {                                                     │
│   contractorId: "clerk_user_id",                            │
│   action: "accept"                                          │
│ }                                                           │
└────────────┬────────────────────────────────────────────────┘
             │
             ▼
Backend:
┌─────────────────────────────────────────────────────────────┐
│ 1. Validate contractor authentication                       │
│ 2. Check booking exists and is in "requested" state         │
│ 3. Verify contractor not over max concurrent jobs limit     │
│ 4. If auto-settings enabled: validate against settings      │
│ 5. Update booking status to "accepted"                      │
│ 6. Create job record                                        │
│ 7. Update contractor stats                                  │
│ 8. Trigger notification to homeowner                        │
└────────────┬────────────────────────────────────────────────┘
             │
             ▼
Database:
┌─────────────────────────────────────────────────────────────┐
│ UPDATE bookings SET status='accepted' WHERE id=X            │
│ INSERT INTO jobs (bookingId, contractorId, ...) VALUES (...) │
│ UPDATE contractors SET completedJobs=... WHERE id=X         │
└────────────┬────────────────────────────────────────────────┘
             │
             ▼
Response:
┌─────────────────────────────────────────────────────────────┐
│ HTTP 200 OK                                                 │
│ {                                                           │
│   success: true,                                            │
│   message: "Booking accepted successfully",                 │
│   job: { id, bookingId, status, amount, ... }              │
│ }                                                           │
└────────────┬────────────────────────────────────────────────┘
             │
             ▼
Frontend Update:
┌─────────────────────────────────────────────────────────────┐
│ 1. setBookings() → Remove booking from list                │
│ 2. setJobs() → Add new job to list                         │
│ 3. Refresh stats calculations                              │
│ 4. Show success toast/notification                          │
│ 5. Re-render Bookings tab & Jobs tab                        │
│ 6. Update stat cards                                        │
└─────────────────────────────────────────────────────────────┘
```

---

## Security & Authentication Flow

```
AUTHENTICATION LAYER:
════════════════════════════════════════════════════════════════

Clerk Integration:
┌────────────────────────────────────┐
│ useUser() Hook                     │
│  ├─ Get: user.id (contractorId)    │
│  ├─ Get: user.email                │
│  ├─ Get: user.publicMetadata       │
│  │   ├─ role ("contractor")        │
│  │   ├─ profileStep (1-5)          │
│  │   └─ other custom fields        │
│  └─ Verify: isSignedIn             │
└────────────────────────────────────┘

useAuth() Hook:
┌────────────────────────────────────┐
│ useAuth() Hook                     │
│  ├─ Get: userId                    │
│  ├─ Get: sessionId                 │
│  ├─ Get: session object            │
│  └─ getToken() for API calls       │
└────────────────────────────────────┘

Protected Route:
┌────────────────────────────────────────────────────┐
│ <ProtectedRoute>                                   │
│   └─ Check: isSignedIn?                           │
│      ├─ No → Navigate to "/"                      │
│      └─ Yes → Render ContractorDashboard          │
│                                                   │
│ Landing Page Logic:                               │
│   ├─ Check: role === "contractor"? ✓              │
│   ├─ Check: profileStep >= 5? ✓                   │
│   └─ No → Redirect to /contractor/onboarding      │
│      Yes → Allow to /contractor-dashboard         │
└────────────────────────────────────────────────────┘

API Calls:
┌────────────────────────────────────────────────────┐
│ Every fetch() includes:                            │
│   ├─ contractorId from useAuth()                   │
│   ├─ Clerk session token (automatic with Clerk)   │
│   └─ Content-Type: application/json               │
│                                                   │
│ Backend validates:                                 │
│   ├─ Token is valid & not expired                 │
│   ├─ contractorId matches token                   │
│   ├─ User has "contractor" role                   │
│   └─ profileStep >= 5                             │
│                                                   │
│ All endpoints require auth headers                │
└────────────────────────────────────────────────────┘
```

---

## Performance & Optimization

```
RENDERING OPTIMIZATION:
════════════════════════════════════════════════════════════════

1. Component Memoization:
   - Tabs content only re-renders when selected
   - Cards re-render only when data changes
   - Static header doesn't re-render on state change

2. Data Fetching:
   - Single fetchDashboardData() call on mount
   - useEffect dependency: [contractorId]
   - Loading state prevents multiple requests

3. State Management:
   - All state at component level (simple)
   - No prop drilling (direct to tabs)
   - No global state library needed

4. API Efficiency:
   - Single GET calls per endpoint (no N+1)
   - POST/PUT only on user action
   - Error responses logged (not re-rendered)

5. Bundle Size:
   - All components from existing Shadcn UI
   - No new dependencies added
   - TypeScript compiles to optimized JS

6. Mobile Optimization:
   - Responsive grid (col-1 → col-4)
   - Conditional rendering of detail columns
   - Touch-friendly button sizes
```

---

## Error Handling Strategy

```
ERROR HANDLING FLOW:
════════════════════════════════════════════════════════════════

API Call Error:
┌────────────────────────────────────────────────┐
│ fetch() request fails                          │
└────────────┬─────────────────────────────────┘
             │
             ▼
┌────────────────────────────────────────────────┐
│ catch error block                              │
│  ├─ console.error(error)                      │
│  ├─ DO NOT updateState (keeps old data)        │
│  ├─ Show toast notification to user            │
│  └─ Provide retry action                       │
└────────────┬─────────────────────────────────┘
             │
             ▼
User sees:
  ├─ Old data still visible (optimistic)
  ├─ Toast error: "Failed to load bookings"
  └─ Retry button or link available

Network Error:
  ├─ User offline → Show alert
  ├─ Timeout → Show "Request taking long..."
  └─ Server error (500) → Show "Server issue, try later"

Empty States:
  ├─ No bookings? "No pending bookings" message
  ├─ No jobs? "Accept bookings to get started"
  ├─ No complaints? "Great job! No complaints"
  └─ Shows contextual help/next action

Type Safety:
  ├─ TypeScript prevents runtime errors
  ├─ All interfaces defined
  ├─ API responses validated
  └─ Type mismatch caught at compile time
```

This architecture provides:
✅ Clear separation of concerns
✅ Secure authentication flow
✅ Efficient state management
✅ Robust error handling
✅ Responsive user interface
✅ Scalable API integration points
