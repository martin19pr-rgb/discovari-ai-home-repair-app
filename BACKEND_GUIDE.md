# Backend Guide - API Reference & Deployment

## 📋 Table of Contents

1. [Quick Start](#quick-start)
2. [API Endpoints](#api-endpoints)
3. [Database Schema](#database-schema)
4. [Authentication](#authentication)
5. [Deployment](#deployment)
6. [Troubleshooting](#troubleshooting)

---

## Quick Start

### Prerequisites

- Node.js 18+
- npm or yarn
- Supabase account
- Clerk account
- Groq API key
- Stripe test account

### Setup (5 minutes)

```bash
# 1. Clone and navigate
cd backend

# 2. Install dependencies
npm install

# 3. Create .env file
cp .env.example .env

# 4. Fill in your credentials
# SUPABASE_URL=https://your-project.supabase.co
# SUPABASE_ADMIN_KEY=your-key
# CLERK_SECRET_KEY=your-key
# GROQ_API_KEY=gsk_...
# STRIPE_SECRET_KEY=sk_test_...

# 5. Run migrations
npm run migrate

# 6. Start server
npm run dev

# Server runs on http://localhost:5000
```

---

## API Endpoints

### Authentication

#### POST /api/auth/register

Register a new user

```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "clerkUserId": "user_123",
    "email": "user@example.com",
    "name": "John Doe",
    "phone": "+27123456789",
    "address": "123 Main St",
    "latitude": -25.7461,
    "longitude": 28.2311,
    "role": "homeowner"
  }'
```

Response:

```json
{
  "success": true,
  "data": {
    "userId": "uuid",
    "email": "user@example.com",
    "role": "homeowner"
  }
}
```

---

### AI Analysis

#### POST /api/ai/analyze

Analyze damage from image

```bash
curl -X POST http://localhost:5000/api/ai/analyze \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_CLERK_TOKEN" \
  -d '{
    "imageUrl": "https://example.com/damage.jpg",
    "description": "Leaking pipe",
    "location": {
      "latitude": -25.7461,
      "longitude": 28.2311
    }
  }'
```

Response:

```json
{
  "success": true,
  "damageType": "Plumbing",
  "severity": "high",
  "estimatedCostRange": {
    "min": 1200,
    "max": 1800
  },
  "insuranceCoverage": true,
  "reportId": "uuid"
}
```

---

### Pricing

#### POST /api/pricing/estimate

Get price estimate

```bash
curl -X POST http://localhost:5000/api/pricing/estimate \
  -H "Content-Type: application/json" \
  -d '{
    "damageType": "Plumbing",
    "severity": "high",
    "location": {
      "latitude": -25.7461,
      "longitude": 28.2311
    }
  }'
```

Response:

```json
{
  "success": true,
  "baseCost": 1125,
  "severityMultiplier": 1.5,
  "finalEstimate": 1688,
  "insuranceDiscount": 338,
  "currency": "ZAR"
}
```

---

### Contractors

#### POST /api/contractors/nearby

Find nearby contractors

```bash
curl -X POST http://localhost:5000/api/contractors/nearby \
  -H "Content-Type: application/json" \
  -d '{
    "location": {
      "latitude": -25.7461,
      "longitude": 28.2311
    },
    "type": "Plumbing",
    "radius": 10
  }'
```

Response:

```json
{
  "success": true,
  "contractors": [
    {
      "id": "uuid",
      "name": "John's Plumbing",
      "type": "Plumbing",
      "rating": 4.5,
      "experience": 8,
      "distance": 2.3,
      "quote": 1500,
      "verified": true
    }
  ],
  "totalFound": 5
}
```

---

### Bookings

#### POST /api/bookings

Create a booking

```bash
curl -X POST http://localhost:5000/api/bookings \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_CLERK_TOKEN" \
  -d '{
    "contractorId": "contractor_uuid",
    "reportId": "report_uuid",
    "estimatedCost": 1500,
    "location": {
      "latitude": -25.7461,
      "longitude": 28.2311
    }
  }'
```

Response:

```json
{
  "success": true,
  "bookingId": "uuid",
  "status": "pending_acceptance"
}
```

#### GET /api/bookings/:bookingId

Get booking details

```bash
curl http://localhost:5000/api/bookings/booking_uuid \
  -H "Authorization: Bearer YOUR_CLERK_TOKEN"
```

---

### Payments

#### POST /api/payments/intent

Create Stripe payment intent

```bash
curl -X POST http://localhost:5000/api/payments/intent \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_CLERK_TOKEN" \
  -d '{
    "amount": 1500,
    "currency": "ZAR",
    "bookingId": "booking_uuid"
  }'
```

Response:

```json
{
  "success": true,
  "clientSecret": "pi_test_...",
  "paymentIntentId": "pi_..."
}
```

#### POST /api/payments/confirm

Confirm payment

```bash
curl -X POST http://localhost:5000/api/payments/confirm \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_CLERK_TOKEN" \
  -d '{
    "paymentIntentId": "pi_...",
    "paymentMethodId": "pm_..."
  }'
```

---

### Ratings

#### POST /api/ratings

Submit rating

```bash
curl -X POST http://localhost:5000/api/ratings \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_CLERK_TOKEN" \
  -d '{
    "bookingId": "booking_uuid",
    "contractorId": "contractor_uuid",
    "rating": 5,
    "review": "Excellent work!"
  }'
```

Response:

```json
{
  "success": true,
  "ratingId": "uuid"
}
```

---

## Database Schema

### Users Table

```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clerk_user_id TEXT UNIQUE NOT NULL,
  email TEXT NOT NULL,
  name TEXT,
  phone TEXT,
  address TEXT,
  latitude FLOAT,
  longitude FLOAT,
  role TEXT CHECK (role IN ('homeowner', 'contractor')),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### Contractor Profiles

```sql
CREATE TABLE contractor_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  specialization TEXT,
  experience_years INT,
  rating FLOAT DEFAULT 0,
  total_jobs INT DEFAULT 0,
  verified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);
```

### Reports

```sql
CREATE TABLE reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  damage_type TEXT,
  severity TEXT,
  description TEXT,
  image_url TEXT,
  latitude FLOAT,
  longitude FLOAT,
  estimated_cost_min INT,
  estimated_cost_max INT,
  created_at TIMESTAMP DEFAULT NOW()
);
```

### Bookings

```sql
CREATE TABLE bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID REFERENCES reports(id),
  contractor_id UUID REFERENCES users(id),
  homeowner_id UUID REFERENCES users(id),
  status TEXT DEFAULT 'pending',
  estimated_cost INT,
  latitude FLOAT,
  longitude FLOAT,
  scheduled_date TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);
```

### Payments

```sql
CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID REFERENCES bookings(id),
  stripe_payment_intent_id TEXT,
  amount INT,
  currency TEXT DEFAULT 'ZAR',
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT NOW()
);
```

---

## Authentication

### Clerk Integration

All endpoints use Clerk JWT verification automatically via `@clerk/express` middleware.

```typescript
// Automatically verified in all protected routes
// Get user info:
const userId = req.auth.userId;
const userEmail = req.auth.sessionClaims.email;
```

### Protected Routes

Add to any route that needs authentication:

```typescript
router.post("/api/bookings", clerkMiddleware(), (req, res) => {
  // User is authenticated
  const userId = req.auth.userId;
});
```

---

## Deployment

### Vercel Deployment

```bash
# 1. Set environment variables in Vercel dashboard
SUPABASE_URL=...
SUPABASE_ADMIN_KEY=...
CLERK_SECRET_KEY=...
GROQ_API_KEY=...
STRIPE_SECRET_KEY=...

# 2. Deploy
vercel deploy --prod

# Backend: https://your-app.vercel.app
```

### Docker Deployment

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

EXPOSE 5000

CMD ["npm", "run", "start"]
```

```bash
docker build -t discovari-backend .
docker run -p 5000:5000 --env-file .env discovari-backend
```

---

## Environment Variables

```env
# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ADMIN_KEY=your-service-role-key

# Authentication
CLERK_SECRET_KEY=your-clerk-secret

# AI & APIs
GROQ_API_KEY=gsk_your_api_key
OPENAI_API_KEY=sk_your_openai_key
GOOGLE_MAPS_API_KEY=your_google_key

# Payments
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Frontend
FRONTEND_URL=http://localhost:5173

# Environment
NODE_ENV=development
PORT=5000
```

---

## Troubleshooting

### Issue: 401 Unauthorized

**Cause**: Missing or invalid Clerk token

**Solution**:

```bash
# Ensure Authorization header is sent:
curl http://localhost:5000/api/bookings/id \
  -H "Authorization: Bearer YOUR_CLERK_TOKEN"
```

### Issue: Database Connection Error

**Solution**:

```bash
# Verify SUPABASE_URL and SUPABASE_ADMIN_KEY are correct
# Test connection:
psql postgresql://postgres:password@db.supabase.co:5432/postgres
```

### Issue: Groq API Error

**Solution**:

```bash
# Check GROQ_API_KEY is valid
# Verify API quota: https://console.groq.com
```

### Issue: CORS Errors

**Solution**: Add frontend URL to CORS allowlist

```typescript
// In server.ts
app.use(
  cors({
    origin: process.env.FRONTEND_URL,
    credentials: true,
  }),
);
```

---

## Testing

```bash
# Run tests
npm run test

# Run with coverage
npm run test:coverage

# E2E testing
npm run test:e2e
```

---

## Monitoring

### Health Check

```bash
curl http://localhost:5000/health
```

Response:

```json
{
  "status": "ok",
  "database": "connected",
  "timestamp": "2026-01-30T10:30:00Z"
}
```

### Logs

```bash
# View logs
npm run logs

# Stream logs
npm run logs:stream
```

---

**Version**: 1.0.0 | **Status**: ✅ Production Ready | **Last Updated**: January 2026
