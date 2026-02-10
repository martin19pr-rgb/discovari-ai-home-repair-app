# Environment Variables Setup

Create a `.env` file in the root directory with the following variables:

```env
# Supabase Configuration (Required)
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

# OpenAI API Key (Required for Vision API photo analysis)
VITE_OPENAI_API_KEY=your_openai_api_key

# Google Maps API Key (Required for real-time tracking and distance calculations)
VITE_GOOGLE_MAPS_API_KEY=your_google_maps_api_key

# Stripe API Keys (Required for payments)
VITE_STRIPE_PUBLISHABLE_KEY=your_stripe_publishable_key

# Optional: Backend API URL
VITE_API_URL=http://localhost:3000
```

## How to Get API Keys

### 1. Supabase
1. Go to https://supabase.com
2. Create a new project
3. Go to Settings → API
4. Copy `Project URL` → `VITE_SUPABASE_URL`
5. Copy `anon public` key → `VITE_SUPABASE_ANON_KEY`

### 2. OpenAI
1. Go to https://platform.openai.com/api-keys
2. Create a new API key
3. Copy the key → `VITE_OPENAI_API_KEY`
4. Ensure you have credits/billing set up

### 3. Google Maps
1. Go to https://console.cloud.google.com/google/maps-apis
2. Enable "Maps JavaScript API" and "Distance Matrix API"
3. Create API key
4. Copy the key → `VITE_GOOGLE_MAPS_API_KEY`
5. Restrict key to your domain for production

### 4. Stripe
1. Go to https://dashboard.stripe.com/apikeys
2. Copy "Publishable key" → `VITE_STRIPE_PUBLISHABLE_KEY`
3. Use test keys for development

## Database Setup

1. Open Supabase SQL Editor
2. Run the migration file: `supabase/migrations/20250101000000_production_schema.sql`
3. Verify tables are created: profiles, contractors, damage_reports, diagnoses, bookings, user_insurance, chat_messages

## Storage Setup

1. In Supabase Dashboard → Storage
2. Create bucket named `damage-images`
3. Set it to public
4. Or run the SQL from the migration file which creates it automatically
