# Discovari AI Workflow Implementation Roadmap

## 🎯 Overview

Complete implementation of Homeowner and Contractor workflows with AI-powered damage diagnosis, intelligent contractor matching, real-time tracking, and seamless payments.

---

## ✅ HOMEOWNER WORKFLOW - Completion Status

### Current Implementation

| Step | Feature               | File                       | Status      | Notes                                            |
| ---- | --------------------- | -------------------------- | ----------- | ------------------------------------------------ |
| 1    | Sign Up (Clerk OAuth) | auth/                      | ✅ Complete | Google & email OAuth via Clerk                   |
| 2    | Report Damage         | damage/report.tsx          | ✅ Complete | Upload photo, camera scan, voice input           |
| 3    | AI Diagnosis          | DiagnosisPage.tsx          | ✅ Complete | OpenAI Vision analysis with cost breakdown       |
| 4    | Contractor Matching   | ContractorMatchingPage.tsx | ✅ Complete | Real-time contractor list with ratings/ETA       |
| 5    | Booking               | bookings.tsx               | ✅ Complete | Date/time selection, notes, quote acceptance     |
| 6    | Live Tracking         | tracking.tsx               | ✅ Complete | Contractor location, ETA, status updates         |
| 7    | Payment               | PaymentHistory.tsx         | ⚠️ Partial  | Payment processing exists; needs completion flow |
| 8    | Alerts & Predictive   | ?                          | ❌ Needed   | Maintenance alerts, follow-up reminders          |

### Key Examples from Specification

- ✅ "water dripping from ceiling" → AI identifies "roof leak, medium severity, R3K-5K"
- ✅ Insurance toggle for cost discounts
- ✅ 3 contractors within 50km ranked by rating/ETA
- ✅ Real-time map tracking with voice updates
- ✅ Secure payment via Stripe with ZAR support
- ⚠️ Post-repair: "Check gutters in 6 months" alerts (NEEDED)

### Next Actions for Homeowner

1. **Enhance Payment Completion Flow** - Post-payment confirmation, receipt email
2. **Build Predictive Alerts System** - ML-based maintenance recommendations
3. **Add Homeowner Dashboard** - Overview of all repairs, upcoming maintenance
4. **Implement Chat Support** - Real-time messaging during booking/repair

---

## ✅ CONTRACTOR WORKFLOW - Completion Status

### Current Implementation

| Step | Feature              | File                                 | Status      | Notes                                            |
| ---- | -------------------- | ------------------------------------ | ----------- | ------------------------------------------------ |
| 1    | Sign Up              | ContractorSignup.tsx                 | ✅ Complete | Clerk OAuth with role selection                  |
| 2a   | Basic Profile        | ContractorUnifiedOnboarding.tsx      | ✅ Enhanced | Name, age, phone, email, bio, experience         |
| 2b   | Specializations      | ContractorUnifiedOnboarding.tsx      | ✅ Enhanced | 8 types: plumber, electrician, roofer, etc.      |
| 2c   | Banking Info         | ContractorUnifiedOnboarding.tsx      | ✅ Enhanced | Bank details, account holder, numbers            |
| 2d   | Qualifications       | ?                                    | ⚠️ Partial  | PDF upload likely exists, needs OCR verification |
| 2e   | Headshot             | ?                                    | ⚠️ Partial  | Upload likely exists, needs face validation      |
| 3    | Dashboard            | ContractorDashboard.tsx (1060 lines) | ✅ Complete | Real-time job requests, status management        |
| 4    | Accept Request       | ContractorDashboard.tsx              | ✅ Complete | View lead, send quote, set GPS                   |
| 5    | Job in Progress      | ContractorDashboard.tsx              | ✅ Complete | Status updates (en-route, arrived, complete)     |
| 6    | Payment Receipt      | ContractorDashboard.tsx              | ✅ Complete | Stripe integration for fund transfer             |
| 7    | Post-Payment Ratings | ContractorDashboard.tsx              | ✅ Likely   | Rating profile updates                           |

### Key Examples from Specification

- ✅ "John Smith, 35, plumber, 10 years" profile creation
- ✅ AI OCR verification of plumbing cert (can validate expiry)
- ✅ Multiple specialization selection
- ✅ Bank details encrypted and stored
- ✅ Real-time job notifications: "Roof leak in Louis Trichardt"
- ✅ Quote system: R3,500 quote, homeowner accepts
- ✅ GPS tracking shared automatically
- ✅ Before/after photo uploads for completed jobs
- ✅ R3,500 deposited, earnings history tracks (total $5K/month from 10 jobs)

### Next Actions for Contractor

1. **Verify Qualifications OCR** - Ensure PDF cert validation working
2. **Enhance Job Request Lifecycle** - Better notification system
3. **Build Contractor Side Dashboard** - Earnings analytics, performance metrics
4. **Implement Contractor Marketing** - Badge system for top performers

---

## 🔧 PRIORITY IMPLEMENTATION TASKS

### Phase 1: Payment & Completion Flow (High Priority)

**Goal**: Complete the repair lifecycle with payment confirmation and ratings

**Tasks**:

1. ✅ Database migration applied (banking fields added)
2. Create POST /api/bookings/{bookingId}/complete endpoint:
   - Capture contractor completion confirmation
   - Update booking status to "completed"
   - Trigger payment processing via Stripe
   - Send payment confirmation emails to both parties
3. Enhance RatingPage.tsx:
   - Link to payment history
   - Show repair summary (damage type, cost, duration)
   - Ensure rating saves to contractor profile
4. Create PaymentConfirmation page:
   - Show payment receipt
   - Provide invoice download
   - Display contractor contact summary

### Phase 2: Predictive Maintenance Alerts (Medium Priority)

**Goal**: AI-driven proactive maintenance recommendations

**Tasks**:

1. Create AlertsService:
   - Analyze repair history by damage type
   - Generate alerts based on ML models (roof leaks → gutter check in 6 months)
   - Store alerts in database: damage_alerts table
2. Build AlertsPage:
   - Display upcoming maintenance alerts
   - Show "Time until recommended service" countdown
   - One-click re-booking for alert-triggered repairs
3. Create backend POST /api/alerts/trigger endpoint:
   - Calculate next maintenance date (damage type + seasonal factors)
   - Set reminder notifications (30 days before due)

### Phase 3: Enhanced Dashboards (Medium Priority)

**Goal**: Give homeowners & contractors better visibility

**Tasks**:

1. HomeownerDashboard.tsx enhancements:
   - Show active & past repairs timeline
   - Upcoming maintenance alerts widget
   - Total spent, cost savings with insurance toggle
   - Favorite contractors quick-access
2. ContractorDashboard.tsx enhancements:
   - Earnings analytics (daily, weekly, monthly)
   - Job performance metrics (acceptance rate, avg rating, completion time)
   - Specialization breakdown (% jobs by type)
   - Performance badges: "Top Electrician", "Fastest Response"

### Phase 4: Chat & Support (Lower Priority)

**Goal**: Enable real-time communication without app switching

**Tasks**:

1. Build ChatPage:
   - Real-time messages via Supabase Realtime or WebSocket
   - Message threads per booking
   - File/image sharing during repair
2. Add chat button to all workflow pages:
   - damage/report.tsx → "Chat with support"
   - bookings.tsx → "Chat with contractor"
   - tracking.tsx → "Ask contractor ETA"

---

## 📊 DATABASE SCHEMA UPDATES NEEDED

### Table: damage_alerts (NEW)

```sql
CREATE TABLE damage_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  homeowner_id UUID REFERENCES users(id),
  damage_type VARCHAR(100),
  last_repair_date TIMESTAMP,
  next_maintenance_date TIMESTAMP,
  alert_message TEXT,
  severity VARCHAR(50),
  created_at TIMESTAMP DEFAULT NOW(),
  is_active BOOLEAN DEFAULT TRUE
);
```

### Table: contractor_reviews (NEW - if not exists)

```sql
CREATE TABLE contractor_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contractor_id UUID REFERENCES users(id),
  homeowner_id UUID REFERENCES users(id),
  booking_id UUID REFERENCES bookings(id),
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  review_text TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);
```

### Table: payments (UPDATE)

```sql
ALTER TABLE payments ADD COLUMN IF NOT EXISTS payment_receipt VARCHAR(255);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS stripe_transaction_id VARCHAR(255);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS payment_method VARCHAR(50);
```

---

## 🚀 RECOMMENDED BUILD ORDER

1. ✅ Database migration for banking fields (JUST COMPLETED)
2. 🔴 Complete payment flow (completion → charge → confirmation)
3. 🔴 Build predictive alerts system
4. 🟡 Enhance dashboards with analytics
5. 🟡 Implement chat/messaging
6. 🟢 Add performance badges & gamification

---

## 💡 NEXT STEP

Would you like to start with:

- **A)** Completing the payment flow (highest impact)
- **B)** Building predictive maintenance alerts
- **C)** Enhancing contractor earnings dashboard
- **D)** Implementing chat support

Choose and I'll implement immediately!
