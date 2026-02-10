# Backend API Integration Guide

## Setup & Connection

### 1. Environment Configuration

Create a `.env` file in the `/backend` directory based on `.env.example`:

```bash
# Required Variables
PUBLIC_APP_URL=http://localhost:5173
#VITE_API_BASE_URL=http://localhost:5000
# Supabase (REQUIRED)
# Get these from Supabase: Settings → API
PUBLIC_SUPABASE_URL=https://lidsdemzcvywaohkezym.supabase.co/
PUBLIC_SUPABASE_ANON_KEY=eyJeyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpremVyeXVob2lkcnNvZ3BlZ2xxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjgzMDQ2NTksImV4cCI6MjA4Mzg4MDY1OX0.PFxpSnLFNOXPhTtYrEgYUS6H4OP11W26f5jqmwoH1Ho
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpremVyeXVob2lkcnNvZ3BlZ2xxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2ODMwNDY1OSwiZXhwIjoyMDgzODgwNjU5fQ.XUlhuEdWKvtF_DL4Ypb7kWJW7UfaFJg_tECb22gSwYo
SUPABASE_PUBLISHABLE_KEY=sb_publishable_V2z8T0hYYh6xse5TBOv1dg_1zLqvUyq
SUPABASE_SECRET_KEY=YOUR_SUPABASE_SECRET_KEY_HERE
///
###CLERK AUTHENTICATION
CLERK_PUBLISHABLE_KEY=pk_test_ZnVuLXR1bmEtNjcuY2xlcmsuYWNjb3VudHMuZGV2JA
# JWT Secret (generate a random string)
# In PowerShell, you can run:
# [Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }))
JWT_SECRET=db2f93e8-1de6-4cf3-9ebf-52ebbe370008
JWT_URL=https://jkzeryuhoidrsogpeglq.supabase.co/auth/v1/.well-known/jwks.json
LEGACY_JWT_KEY=VIVTrEXx6KOdgsCzTJYqWnMNNfB79chyhjqfo58/CLk3FEjDOhYZzxEbd/Ej/nb84TuZC8aBjWX9zU7JYs9Lqg==

# Google Cloud Vision API (optional for now)
GOOGLE_CLOUD_PROJECT_ID=
GOOGLE_MAPS_API_KEY=
GOOGLE_CLOUD_VISION_API_KEY=
GOOGLE_APPLICATION_CREDENTIALS=

# Google Maps API (optional)
PUBLIC_GOOGLE_MAPS_API_KEY=372729190752-ejtd9b2nnjgtnsg6qei26u672rbues6l.apps.googleusercontent.com

# OpenAI API (optional)
OPENAI_API_KEY=YOUR_OPENAI_API_KEY_HERE

# AWS S3 (optional - for media storage)
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_REGION=us-east-1
AWS_S3_BUCKET_NAME=discovari-media

# groq api key
GROQ_API_KEY=YOUR_GROQ_API_KEY_HERE

#STRIPE API KEY
STRIPE_SECRET_KEY=
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
# Optional
FRONTEND_URL=http://localhost:5173
NODE_ENV=development
PORT=5000
```

### 2. Database Setup

Run migrations in Supabase Dashboard → SQL Editor:

```sql
-- Run migrations.sql from backend/db/migrations.sql
-- Creates tables: users, contractor_profiles, reports, bookings, payments, ratings
```

### 3. Start Backend Locally

```bash
cd backend
npm install
npm run dev
# Server runs on http://localhost:5000
```

## API Endpoints

### AI Analysis

- **POST** `/api/ai/analyze`
  - Body: `{ imageUrl, description, location }`
  - Response: `{ damageType, severity, estimatedCostRange, materials, reportId }`

### Pricing

- **POST** `/api/pricing/estimate`
  - Body: `{ damageType, severity, location }`
  - Response: `{ baseCost, severityMultiplier, finalEstimate, insuranceDiscount }`

### Contractors

- **POST** `/api/contractors/nearby`
  - Body: `{ location, type, radius }`
  - Response: `{ contractors[], totalFound }`
- **GET** `/api/contractors/:contractorId`
- **PUT** `/api/contractors/profile`
- **PATCH** `/api/contractors/status`
  - Body: `{ contractorId, status, latitude?, longitude? }`
- **POST** `/api/contractors/slots`
- **POST** `/api/contractors/verify`

### Bookings

- **POST** `/api/bookings`
  - Body: `{ contractorId, reportId, estimatedCost, location, description }`
  - Response: `{ bookingId, data }`
- **GET** `/api/bookings/:bookingId`
- **PUT** `/api/bookings/:id`
  - Body: `{ status }`
- **POST** `/api/bookings/:id/quote`

### Payments

- **POST** `/api/payments/intent`
  - Body: `{ amount, bookingId, currency }`
  - Response: `{ clientSecret, paymentIntentId }`
- **POST** `/api/payments/confirm`
  - Body: `{ paymentIntentId, paymentMethodId }`
  - Response: `{ success, status }`
- **POST** `/api/payments/webhook`

### Ratings

- **POST** `/api/ratings`
  - Body: `{ bookingId, contractorId, rating, review }`
  - Response: `{ success, data }`

## Frontend Connection

Frontend API calls in `src/api/homeowner.ts` are now connected to backend:

1. **Damage Analysis Flow**:

   ```
   POST /api/ai/analyze → reportId
   POST /api/pricing/estimate → pricing details
   ```

2. **Contractor Matching**:

   ```
   POST /api/contractors/nearby → contractors list
   ```

3. **Booking & Payment**:

   ```
   POST /api/bookings → bookingId
   POST /api/payments/intent → clientSecret
   POST /api/payments/confirm → payment confirmation
   ```

4. **Rating**:
   ```
   POST /api/ratings → rating submitted
   ```

## Architecture

```
backend/
├── routes/
│   ├── ai.ts              # AI analysis & Vision API
│   ├── contractors.ts     # Contractor operations
│   ├── bookings.ts        # Booking management
│   ├── payments.ts        # Stripe integration
│   ├── pricing.ts         # Price estimation
│   ├── ratings.ts         # Rating & review
│   └── auth.ts            # Authentication
├── services/
│   ├── supabaseAdmin.ts   # DB client
│   ├── openaiService.ts   # OpenAI Vision
│   ├── groqService.ts     # Groq reasoning
│   ├── googleMapsService.ts # Distance/ETA
│   └── xaiGrokService.ts  # xAI Grok
├── utils/
│   └── priceCalc.ts       # Price calculation
├── db/
│   └── migrations.sql     # Database schema
└── server.ts              # Express app

frontend/
└── src/api/
    └── homeowner.ts       # Frontend API client
```

## Deployment (Vercel)

1. **Push to GitHub**:

   ```bash
   git push origin main
   ```

2. **Deploy with Vercel**:

   ```bash
   vercel deploy --prod
   ```

3. **Set Environment Variables** in Vercel Dashboard:
   - SUPABASE_URL
   - SUPABASE_ADMIN_KEY
   - CLERK_SECRET_KEY
   - OPENAI_API_KEY
   - GROQ_API_KEY
   - GOOGLE_MAPS_API_KEY
   - STRIPE_SECRET_KEY
   - STRIPE_WEBHOOK_SECRET

## Testing

### Health Check

```bash
curl http://localhost:5000/health
```

### AI Analysis

```bash
curl -X POST http://localhost:5000/api/ai/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "imageUrl": "https://example.com/damage.jpg",
    "description": "Broken pipe in kitchen",
    "location": "Johannesburg"
  }'
```

### Get Nearby Contractors

```bash
curl -X POST http://localhost:5000/api/contractors/nearby \
  -H "Content-Type: application/json" \
  -d '{
    "location": "Sandton, Johannesburg",
    "type": "Plumbing",
    "radius": 50
  }'
```

## Realtime Features

Supabase Realtime channels broadcast updates:

- `contractor:${contractorId}` - New booking notifications
- `booking:${bookingId}` - Status updates
- `contractor_profiles` - Status/availability changes

Frontend hooks listen via Supabase realtime subscriptions.

## Notes

- All prices in ZAR (South African Rand)
- Stripe test mode enabled
- OpenAI Vision model: gpt-4o
- Groq for reasoning/pricing estimation
- Mock contractors returned until real DB population
- Realtime via Supabase subscriptions
