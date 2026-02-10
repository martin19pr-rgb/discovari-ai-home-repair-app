# Discovari AI Backend

Production-ready Node.js + Express backend for Discovari AI plumbing service platform.

## Features

- **Authentication**: Clerk webhook user sync to Supabase
- **AI Analysis**: OpenAI Vision + Groq reasoning for damage assessment
- **Contractor Management**: Real-time location, status, and availability
- **Bookings**: Complete booking lifecycle with real-time updates
- **Payments**: Stripe integration with webhook handling
- **Storage**: Supabase Storage for damage images
- **Database**: PostgreSQL via Supabase with real-time subscriptions

## Tech Stack

- Node.js + Express (TypeScript)
- Supabase (Database, Storage, Realtime)
- Clerk (Authentication)
- OpenAI (Vision API)
- Groq (Reasoning/Analysis)
- Stripe (Payments)
- Helmet (Security)
- CORS (Cross-origin)

## Running locally

The frontend (Vite) proxies `/api` to **http://localhost:5001**. You must start the backend or you'll see `ECONNREFUSED` when calling any API.

```bash
cd backend
npm run dev
```

Leave this running in a separate terminal while you run `npm run dev` in the `frontend` folder.

## Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Environment variables**:
   Copy `.env.example` to `.env` and fill in your values:
   ```bash
   cp .env.example .env
   ```

   Required variables:
   - `SUPABASE_URL`: Your Supabase project URL
   - `SUPABASE_SERVICE_ROLE_KEY`: Service role key (server-side)
   - `OPENAI_API_KEY`: OpenAI API key for Vision
   - `GROQ_API_KEY`: Groq API key for reasoning
   - `STRIPE_SECRET_KEY`: Stripe secret key
   - `STRIPE_WEBHOOK_SECRET`: Stripe webhook secret
   - `CLERK_WEBHOOK_SECRET`: Clerk webhook secret

3. **Database setup**:
   Run the SQL schema in your Supabase SQL Editor (see schema below).

4. **Start development server**:
   ```bash
   npm run dev
   ```

5. **Build for production**:
   ```bash
   npm run build
   npm start
   ```

## API Routes

### Authentication (`/api/auth`)
- `POST /api/auth/clerk-webhook` - Clerk webhook for user sync

### AI Analysis (`/api/ai`)
- `POST /api/ai/analyze` - Analyze damage image with AI
- `GET /api/ai/reports/:userId` - Get user's analysis reports

### Contractors (`/api/contractors`)
- `GET /api/contractors/nearby?lat=&lng=&radius=` - Get nearby contractors
- `PATCH /api/contractors/status` - Update contractor status/location
- `GET /api/contractors/:contractorId` - Get contractor profile
- `PATCH /api/contractors/slots` - Update appointment slots

### Bookings (`/api/bookings`)
- `POST /api/bookings` - Create new booking
- `PATCH /api/bookings/:id/accept` - Accept booking (contractor)
- `PATCH /api/bookings/:id/status` - Update booking status
- `GET /api/bookings/user/:userId` - Get user's bookings
- `GET /api/bookings/:id` - Get booking details

### Payments (`/api/payments`)
- `POST /api/payments/create-intent` - Create Stripe payment intent
- `POST /api/payments/stripe-webhook` - Stripe webhook handler
- `GET /api/payments/:id` - Get payment status
- `GET /api/payments/booking/:bookingId` - Get booking payments

## Database Schema

```sql
-- Users synced from Clerk
create table users (
  id uuid primary key default uuid_generate_v4(),
  clerk_user_id text unique,
  email text,
  role text check (role in ('homeowner', 'contractor')),
  name text, 
  phone text, 
  address text,
  created_at timestamptz default now()
);

-- Contractor profiles
create table contractor_profiles (
  user_id uuid references users(id) on delete cascade primary key,
  plumbing_role text not null,
  latitude float8, 
  longitude float8,
  status text default 'available' check (status in ('available', 'offline', 'on_site')),
  appointment_slots jsonb[] default '[]',
  updated_at timestamptz default now()
);

-- Damage reports
create table reports (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references users(id),
  image_url text,
  description text,
  ai_analysis jsonb,
  price_calc jsonb,
  created_at timestamptz default now()
);

-- Bookings
create table bookings (
  id uuid primary key default uuid_generate_v4(),
  homeowner_id uuid references users(id),
  contractor_id uuid references users(id),
  report_id uuid references reports(id),
  appointment_time timestamptz,
  status text default 'requested',
  insurance_selected boolean default false,
  payment_status text default 'pending',
  created_at timestamptz default now()
);

-- Payments
create table payments (
  id uuid primary key default uuid_generate_v4(),
  booking_id uuid references bookings(id),
  stripe_intent_id text,
  amount_cents integer,
  status text,
  created_at timestamptz default now()
);
```

## Realtime Setup

Enable realtime on these tables in Supabase:
- `contractor_profiles` (for status/location updates)
- `bookings` (for booking status changes)

## Storage Setup

Create a `damage-images` bucket in Supabase Storage with public access for AI analysis.

## Security Features

- Helmet.js for security headers
- Rate limiting (100 requests per 15 minutes)
- CORS configuration
- Clerk webhook signature verification
- Stripe webhook signature verification
- Service role access to Supabase (server-side only)

## Development Notes

- TypeScript with strict mode enabled
- Auto-reload with `ts-node-dev`
- Comprehensive error handling
- Structured logging
- Environment variable validation
