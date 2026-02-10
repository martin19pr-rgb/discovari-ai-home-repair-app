# User Dashboard Workflow Implementation Plan

## Overview

End-to-end workflow from Clerk sign-up to payment completion with voice-controlled AI assistant (Diva/Disco).

## Phase 1: Database Extensions (Supabase)

- [x] Add `current_location` jsonb to `contractor_profiles`
- [x] Add `quote_amount`, `appointment_slot`, `tracking_channel` to `bookings`
- [x] Update `payments` with `user_id` (owner) and `contractor_id` for history tracking
- [ ] Add RLS policies for realtime channels

## Phase 2: Backend API Endpoints

### Authentication & Onboarding

- `POST /api/auth/signup` - Role selection + profile setup
- `PUT /api/auth/profile/:userId` - Update profile (address, phone)

### Contractors

- `PUT /api/contractors/status` - Update status (available/offline/on-site)
- `GET /api/contractors/nearby` - Get contractors by location/role
- `PUT /api/contractors/location` - Update current location (tracking)

### Reports & Diagnosis

- `POST /api/reports` - Submit damage report with image
- `POST /api/ai/analyze` - AI analysis (OpenAI/Groq)
- `GET /api/reports/:reportId` - Retrieve diagnosis results

### Bookings

- `POST /api/bookings/quote` - Request quote from contractor
- `GET /api/bookings/:bookingId` - Booking details
- `PUT /api/bookings/:bookingId` - Update status (accept/track/complete)
- `POST /api/bookings/:bookingId/slots` - Book appointment slot

### Payments

- `POST /api/payments/intent` - Create Stripe payment intent
- `POST /api/payments/confirm` - Confirm payment
- `GET /api/payments/history` - Payment history (filtered by role)

### Voice Processing

- `POST /api/voice/process` - Process voice transcript (extract action/parameters)

## Phase 3: Frontend Components & Pages

### Core Pages

- **Onboarding** (`/onboarding`) - Role selection, profile setup
- **Dashboard** (`/dashboard`) - Hub with tabs (Reports, Bookings, Messages, Profile)
- **Damage Report** (`/report`) - Capture image + description
- **Diagnosis** (`/diagnosis/:reportId`) - Results + insurance toggle
- **Matching** (`/matching/:reportId`) - Contractor list + quote request
- **Tracking** (`/tracking/:bookingId`) - Realtime map + distance/ETA
- **Payments** (`/payments/:bookingId`) - Stripe checkout
- **Payment History** (`/history`) - Payment records (users/contractors split view)

### Voice Assistant

- **VoiceAssistant.tsx** - Siri-like always-listening component
  - Names: "Diva" (female), "Disco" (male)
  - Web Speech API integration
  - Process voice commands throughout app
  - Synthesis for responses

## Phase 4: Realtime Features

- **useRealtimeContractors** - Subscribe to contractor_profiles (status/location changes)
- **useRealtimeBookings** - Subscribe to bookings (quote/accept updates)
- **useRealtimePayments** - Subscribe to payments for history
- Websocket channels with RLS security

## Phase 5: Integrations

- **Google Maps** - Location geocoding, distance/ETA matrix
- **Stripe** - Payment processing (ZAR, test mode)
- **Web Speech API** - Recognition + synthesis
- **Supabase Realtime** - Websockets for live updates

## Database Schema Extensions

### contractor_profiles

```sql
ALTER TABLE contractor_profiles ADD COLUMN current_location JSONB DEFAULT NULL;
-- {lat: float, lng: float, timestamp: timestamptz}
```

### bookings

```sql
ALTER TABLE bookings ADD COLUMN quote_amount NUMERIC(10,2) DEFAULT NULL;
ALTER TABLE bookings ADD COLUMN appointment_slot TIMESTAMPTZ DEFAULT NULL;
ALTER TABLE bookings ADD COLUMN tracking_channel TEXT DEFAULT NULL;
```

### payments

```sql
ALTER TABLE payments ADD COLUMN user_id UUID NOT NULL REFERENCES users(id);
ALTER TABLE payments ADD COLUMN contractor_id UUID REFERENCES users(id);
-- RLS: Select where user_id=auth.uid OR contractor_id=auth.uid
```

## Workflow Summary

### 1. Post-Sign-Up

- Redirect to `/onboarding`
- Voice: "Welcome! Homeowner or contractor?"
- Role selection → profile setup (name, phone, address)
- API: `POST /api/auth/signup`
- Redirect to `/dashboard`

### 2. Dashboard

- Realtime contractor list (available/on-site)
- Google Maps showing nearby contractors
- Voice: "Show available contractors" → read list
- Actions: "Start New Report" or "Update Status"

### 3. Damage Report

- Voice: "Describe the damage" → transcribe to form
- Camera capture via voice or manual upload
- Voice: "Take photo" → camera trigger
- API: `POST /api/ai/analyze`
- Redirect to `/diagnosis/:reportId`

### 4. Diagnosis

- Display AI results (damage type, cost, severity)
- Voice: "Use insurance?" → toggle
- Button: "Match Contractors" → `/matching/:reportId`

### 5. Contractor Matching

- Realtime filtered list (role, location, status)
- Voice: "Request quote from [name]" → API
- Show contractor response
- Accept → Create booking → `/tracking/:bookingId`

### 6. Tracking

- Realtime contractor location on map
- Distance/ETA via Google Maps
- Voice: "Track contractor" → read distance/ETA
- Voice: "Cancel booking" → cancel

### 7. Payments

- Contractor marks job complete
- Owner rates/reviews
- Voice: "Pay now" → Stripe checkout
- Voice: "Confirm payment" → API confirm
- Payment history accessible via voice

## Implementation Status

- ✅ Clerk auth integrated
- ✅ Voice assistant core exists
- ✅ Camera scanning available
- ✅ Damage reporting flow exists
- ❌ Onboarding page needs role selection modal
- ❌ Dashboard needs realtime contractor list + maps
- ❌ Realtime tracking needs current_location tracking
- ❌ Payment history page needed
- ❌ Voice commands need backend processing
- ❌ Stripe integration needs expansion for full flow
