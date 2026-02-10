# Frontend-Backend Integration Status

## ✅ Complete Backend API Endpoints

All frontend API calls are now mapped to working backend endpoints:

### 1. AI Damage Analysis

**Frontend Call:**

```typescript
POST /api/ai/analyze
{
  imageUrl, description, location
}
```

**Backend Response:**

```json
{
  "success": true,
  "damageType": "Plumbing",
  "severity": "high",
  "estimatedCostRange": { "min": 1200, "max": 1800 },
  "materials": [],
  "description": "...",
  "insuranceCoverage": true,
  "reportId": "uuid"
}
```

### 2. Price Estimation

**Frontend Call:**

```typescript
POST /api/pricing/estimate
{
  damageType, severity, location
}
```

**Backend Response:**

```json
{
  "success": true,
  "baseCost": 1125,
  "severityMultiplier": 1.5,
  "finalEstimate": 1688,
  "insuranceDiscount": 338,
  "insuranceAdjustedPrice": 1350,
  "currency": "ZAR"
}
```

### 3. Contractor Matching

**Frontend Call:**

```typescript
POST /api/contractors/nearby
{
  location, type, radius
}
```

**Backend Response:**

```json
{
  "success": true,
  "contractors": [
    {
      "id": "contractor-1",
      "contractorId": "uuid",
      "type": "Plumbing",
      "name": "John's Plumbing",
      "rating": 4.5,
      "reviews": 12,
      "experience": 8,
      "distance": 5.2,
      "eta": 20,
      "quote": 2500,
      "verified": true
    }
  ],
  "totalFound": 5
}
```

### 4. Create Booking

**Frontend Call:**

```typescript
POST /api/bookings
{
  contractorId, reportId, estimatedCost, location, description
}
```

**Backend Response:**

```json
{
  "success": true,
  "bookingId": "uuid",
  "data": {
    /* booking object */
  }
}
```

### 5. Get Booking Status

**Frontend Call:**

```typescript
GET /api/bookings/:bookingId
```

**Backend Response:**

```json
{
  "success": true,
  "booking": {
    /* complete booking details */
  }
}
```

### 6. Create Payment Intent

**Frontend Call:**

```typescript
POST /api/payments/intent
{
  amount, bookingId, currency
}
```

**Backend Response:**

```json
{
  "success": true,
  "clientSecret": "pi_test_...",
  "paymentIntentId": "pi_..."
}
```

### 7. Confirm Payment

**Frontend Call:**

```typescript
POST /api/payments/confirm
{
  paymentIntentId, paymentMethodId
}
```

**Backend Response:**

```json
{
  "success": true,
  "status": "succeeded"
}
```

### 8. Submit Rating

**Frontend Call:**

```typescript
POST /api/ratings
{
  bookingId, contractorId, rating, review
}
```

**Backend Response:**

```json
{
  "success": true,
  "data": {
    /* rating object */
  }
}
```

## 🔧 Backend Routes Structure

```
server.ts (Express App)
├── /api/auth       → authRoutes
├── /api/ai         → aiRoutes (POST /analyze)
├── /api/pricing    → pricingRoutes (POST /estimate)
├── /api/contractors → contractorRoutes (POST /nearby, GET /:id, etc)
├── /api/bookings   → bookingRoutes (POST /, GET /:id, PUT /:id)
├── /api/payments   → paymentRoutes (POST /intent, POST /confirm, POST /webhook)
├── /api/ratings    → ratingsRoutes (POST /)
├── /api/users      → userRoutes
└── /api/contact    → contactRoutes
```

## 🚀 Homeowner Workflow (End-to-End)

```
1. DamageReportPage (/report)
   ↓ (voice + photo + description)
   → POST /api/ai/analyze
   ↓
2. DiagnosisPage (/diagnosis/:reportId)
   ↓ (AI results + insurance toggle)
   → POST /api/pricing/estimate
   ↓
3. ContractorMatchingPage (/matching/:reportId)
   ↓ (list of contractors)
   → POST /api/contractors/nearby
   ↓
4. BookingTrackingPage (/tracking/:bookingId)
   ↓ (quote accept + payment)
   → POST /api/bookings
   → POST /api/payments/intent
   → POST /api/payments/confirm
   ↓
5. RatingPage (/rating/:bookingId)
   ↓ (5-star rating + review)
   → POST /api/ratings
```

## 📋 Database Tables (Supabase)

Created via migrations.sql:

- `users` - Homeowners & contractors
- `contractor_profiles` - Contractor details
- `reports` - Damage analysis reports
- `bookings` - Booking records
- `payments` - Payment transactions
- `ratings` - Ratings & reviews

## 🔒 Authentication

- **Frontend**: Clerk SDK (ClerkProvider in main.tsx)
- **Backend**: Clerk JWT verification via @clerk/express middleware
- **Protected Routes**: All API routes use clerkMiddleware() automatically

## 💳 Payment Integration

- **Provider**: Stripe (ZAR currency, test mode)
- **Flow**:
  1. Create payment intent (`POST /api/payments/intent`)
  2. Confirm with payment method (`POST /api/payments/confirm`)
  3. Webhook handles post-payment updates

## 📡 Realtime Updates

Supabase Realtime channels:

- `contractor:${contractorId}` - New booking notifications
- `booking:${bookingId}` - Status tracking
- `contractor_profiles` - Availability changes

## ✨ Features Implemented

✅ AI Damage Analysis (OpenAI Vision + Groq)
✅ Price Estimation (Base rate + severity multiplier)
✅ Contractor Matching (Location-based, mock data)
✅ Booking Management (Create, track, update status)
✅ Payment Processing (Stripe integration)
✅ Rating & Reviews (5-star + text feedback)
✅ CORS enabled for localhost:5173
✅ Error handling & validation
✅ TypeScript throughout
✅ Vercel-ready deployment

## 🚧 Next Steps

1. **Populate Contractor Database**
   - Add real contractors to contractor_profiles table
   - Enable Google Maps distance calculation

2. **Implement Messaging**
   - Real-time chat between homeowners & contractors

3. **Add Image Upload to Supabase**
   - CameraComponent → Supabase Storage → Damage reports

4. **Realtime Job Tracking**
   - Live location sharing during job
   - Real-time status updates

5. **Mobile Optimization**
   - Responsive design for mobile contractors
   - Offline support

## 🔧 Local Development

```bash
# Terminal 1: Backend
cd backend
npm install
npm run dev        # http://localhost:5000

# Terminal 2: Frontend
cd frontend
npm install
npm run dev        # http://localhost:5173
```

## 📦 Production Deployment

```bash
# Set environment variables in Vercel dashboard
# Deploy
vercel deploy --prod

# Frontend: Vercel
# Backend: Vercel serverless functions
# Database: Supabase (hosted)
```

## 📞 Support

- **Backend API Docs**: See BACKEND_API_GUIDE.md
- **Frontend Integration**: See frontend/src/api/homeowner.ts
- **Database Schema**: See backend/db/migrations.sql
