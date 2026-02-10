# Complete Backend-Frontend Architecture

## 🏗️ System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    FRONTEND (React/TypeScript)              │
│                      :5173                                   │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  Pages:                       API Client:                    │
│  • DamageReportPage ────┐      homeowner.ts                  │
│  • DiagnosisPage ───────├──→  - damage.analyzeDamage()      │
│  • ContractorMatchingPage┤     - damage.getPricing()        │
│  • BookingTrackingPage  │     - contractors.getNearby()     │
│  • RatingPage ──────────┘     - bookings.create()           │
│                               - payment.createIntent()       │
│  Components:                  - payment.confirmPayment()    │
│  • CameraComponent            - ratings.submitRating()      │
│  • VoiceAssistant                                           │
│  • HeroSection                                              │
│                                                               │
└────────────┬─────────────────────────────────────────────────┘
             │ HTTP Requests (CORS enabled)
             ▼
┌─────────────────────────────────────────────────────────────┐
│              BACKEND (Express/Node.js)                       │
│                  :5000                                        │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  Routes:                  Services:                          │
│                                                               │
│  /api/ai                  ├─ openaiService.ts              │
│    └─ POST /analyze ──────→  (Vision analysis)             │
│                            ├─ groqService.ts               │
│  /api/pricing              │  (Pricing reasoning)          │
│    └─ POST /estimate ────→ ├─ supabaseAdmin.ts            │
│                            │  (Database operations)        │
│  /api/contractors          ├─ googleMapsService.ts        │
│    └─ POST /nearby ───────→  (Distance calculation)       │
│    └─ GET /:id                                            │
│    └─ PUT /profile                                        │
│                            ├─ stripeService.ts*           │
│  /api/bookings             │  (Payment intent)            │
│    └─ POST / ────────────→ └─ xaiGrokService.ts          │
│    └─ GET /:id             (Alternative reasoning)         │
│    └─ PUT /:id                                            │
│                                                               │
│  /api/payments                                              │
│    └─ POST /intent ──────→ Stripe API                      │
│    └─ POST /confirm                                        │
│    └─ POST /webhook                                        │
│                                                               │
│  /api/ratings                                               │
│    └─ POST / ───────────→ Database                         │
│                                                               │
│  Middleware:                                                 │
│    • clerkMiddleware() - JWT verification                   │
│    • cors() - Allow localhost:5173                          │
│    • helmet() - Security headers                            │
│    • rateLimit() - DDoS protection                          │
│                                                               │
└────────────┬──────────────────────────────────────────────────┘
             │
      ┌──────┴──────────────────────┐
      ▼                              ▼
┌───────────────────┐      ┌──────────────────────┐
│   Supabase        │      │   External APIs      │
│   (Postgres)      │      │                      │
├───────────────────┤      ├──────────────────────┤
│ Tables:           │      │ • OpenAI Vision      │
│ • users           │      │ • Groq               │
│ • contractor_...  │      │ • Stripe             │
│ • reports         │      │ • Google Maps        │
│ • bookings        │      │                      │
│ • payments        │      │ (Optional: xAI Grok) │
│ • ratings         │      │                      │
│                   │      │                      │
│ Storage:          │      │                      │
│ • damage-images   │      │                      │
│                   │      │                      │
│ Realtime:         │      │                      │
│ • contractor:*    │      │                      │
│ • booking:*       │      │                      │
│ • contractor_...  │      │                      │
└───────────────────┘      └──────────────────────┘
```

## 🔄 Data Flow Examples

### Example 1: Damage Analysis Workflow

```
User Action:
  1. Take photo + record voice + write description

Frontend (DamageReportPage):
  2. homeownerApi.damage.analyzeDamage({
       imageUrl: string (from camera),
       description: string (from voice + text),
       location: string
     })

HTTP Request:
  3. POST /api/ai/analyze
     Content-Type: application/json
     Body: { imageUrl, description, location }

Backend (routes/ai.ts):
  4. Receive request
  5. Call openaiService.analyzeWithOpenAI(imageUrl, description)
     → OpenAI Vision API analyzes image
     ← Returns: { category, severity, description, confidence }

  6. Call groqService.reasonWithGroq(visionResult)
     → Groq API reasons about severity & costs
     ← Returns: { estimatedHours, materials, urgency, etc }

  7. Call priceCalc.calculatePlumbingPrice(reasoning, insurance)
     → Calculates: baseCost * severityMultiplier
     ← Returns: { basePrice, totalPrice, laborCost, etc }

  8. Insert report to Supabase:
     supabaseAdmin.from('reports').insert({
       user_id, image_url, description, location,
       ai_analysis: { vision, reasoning },
       price_calc: finalPrice
     })

HTTP Response:
  9. Return:
     {
       damageType: "Plumbing",
       severity: "high",
       estimatedCostRange: { min: 1200, max: 1800 },
       materials: [],
       reportId: "uuid"
     }

Frontend (DiagnosisPage):
  10. Display results
  11. User toggles insurance → -20% discount
  12. Click continue
```

### Example 2: Contractor Matching Workflow

```
Frontend (ContractorMatchingPage):
  1. homeownerApi.contractors.getNearbyContractors(
       location: "Sandton, Johannesburg",
       type: "Plumbing",
       radius: 50
     )

HTTP Request:
  2. POST /api/contractors/nearby
     Body: { location, type, radius }

Backend (routes/contractors.ts):
  3. Receive request
  4. Query Supabase:
     contractor_profiles
       .select('*, user:users(*)')
       .eq('status', 'available')
     ← Returns: contractors array

  5. For each contractor, calculate distance:
     Option A: Google Maps API (if GOOGLE_MAPS_API_KEY)
       → Get distance matrix
       ← distanceKm, durationMinutes

     Option B: Haversine fallback
       → Calculate great-circle distance
       ← distanceKm, durationMinutes

  6. Mock data enhancement:
     Add: quote, rating, reviews, experience
     Calculate: ETA based on distance

  7. Filter by radius
  8. Sort by distance

HTTP Response:
  9. Return:
     {
       contractors: [
         {
           id, name, rating, reviews, distance, eta,
           quote, verified, bio, phone
         },
         ...
       ],
       totalFound: 5
     }

Frontend (ContractorMatchingPage):
  10. Display contractor cards
  11. User clicks "Request" button
```

### Example 3: Payment Workflow

```
Frontend (BookingTrackingPage):
  1. User enters card details (test: 4242 4242 4242 4242)
  2. Click "Complete Payment"
  3. homeownerApi.payment.createPaymentIntent(
       amount: 2500,
       bookingId: "uuid",
       currency: "ZAR"
     )

HTTP Request:
  4. POST /api/payments/intent
     Body: { amount, bookingId, currency }

Backend (routes/payments.ts):
  5. Receive request
  6. Create Stripe payment intent:
     stripe.paymentIntents.create({
       amount: 250000,  // in cents
       currency: "zar",
       metadata: { bookingId }
     })

  7. Stripe creates intent

HTTP Response:
  8. Return:
     {
       clientSecret: "pi_test_..._secret_...",
       paymentIntentId: "pi_test_..."
     }

Frontend (BookingTrackingPage):
  9. Receive clientSecret
  10. Frontend Stripe library confirms payment:
      stripe.confirmCardPayment(clientSecret, {
        payment_method: {
          card: { /* card element */ },
          billing_details: { name, email }
        }
      })

  11. User completes 3D Secure (if required)

Frontend (BookingTrackingPage):
  12. homeownerApi.payment.confirmPayment(
        paymentIntentId,
        paymentMethodId
      )

HTTP Request:
  13. POST /api/payments/confirm
      Body: { paymentIntentId, paymentMethodId }

Backend (routes/payments.ts):
  14. Receive request
  15. Confirm payment intent:
      stripe.paymentIntents.confirm(paymentIntentId, {
        payment_method: paymentMethodId
      })

  16. If status === 'succeeded':
      - Insert to payments table
      - Update booking status to 'payment_confirmed'
      - (Webhook will handle async confirmations)

HTTP Response:
  17. Return: { success: true, status: 'succeeded' }

Frontend (BookingTrackingPage):
  18. Show success message
  19. Redirect to RatingPage
```

### Example 4: Realtime Booking Updates

```
Backend (routes/bookings.ts):
  1. When booking created:
     broadcastUpdate(
       `contractor:${contractorId}`,
       'new_booking',
       { ...bookingData }
     )

Supabase Realtime:
  2. Broadcast to contractor's channel

Frontend (ContractorDashboard):
  3. Subscribe:
     supabaseClient
       .channel(`contractor:${contractorId}`)
       .on('broadcast', { event: 'new_booking' }, (payload) => {
         setNewBooking(payload);
       })
       .subscribe();

  4. Display new booking in "Requests" tab
  5. Contractor clicks "Accept"

Frontend → Backend:
  6. PUT /api/bookings/:id
     Body: { status: 'accepted' }

Backend (routes/bookings.ts):
  7. Update booking
  8. Broadcast to homeowner's channel

Supabase Realtime:
  9. Send update to homeowner

Frontend (BookingTrackingPage):
  10. Realtime subscription receives update
  11. Change status from "Requested" to "Contractor Response"
  12. Show timeline update
```

## 📊 Database Relationships

```
users
  ├─ id (PK)
  ├─ clerk_user_id (unique)
  ├─ email
  ├─ role ('homeowner' | 'contractor')
  ├─ name
  ├─ phone
  └─ address

contractor_profiles
  ├─ user_id (FK → users.id, PK)
  ├─ plumbing_role
  ├─ latitude
  ├─ longitude
  ├─ status
  ├─ appointment_slots (JSONB)
  ├─ rating
  └─ total_jobs

reports
  ├─ id (PK)
  ├─ user_id (FK → users.id)
  ├─ image_url
  ├─ description
  ├─ location
  ├─ ai_analysis (JSONB)
  ├─ price_calc (JSONB)
  └─ created_at

bookings
  ├─ id (PK)
  ├─ homeowner_id (FK → users.id)
  ├─ contractor_id (FK → users.id)
  ├─ report_id (FK → reports.id)
  ├─ estimated_cost
  ├─ location
  ├─ description
  ├─ status ('requested' | 'accepted' | 'payment_confirmed' | 'completed')
  └─ created_at

payments
  ├─ id (PK)
  ├─ booking_id (FK → bookings.id)
  ├─ amount
  ├─ currency
  ├─ status
  ├─ stripe_intent_id
  └─ created_at

ratings
  ├─ id (PK)
  ├─ booking_id (FK → bookings.id)
  ├─ contractor_id (FK → users.id)
  ├─ rating (1-5)
  ├─ review (text)
  └─ created_at
```

## 🔐 Authentication Flow

```
User (Frontend):
  1. Click "Sign up" (Clerk SignUpButton)

Clerk:
  2. Redirect to Clerk signup form
  3. User completes signup
  4. Clerk redirects back to app
  5. ClerkProvider wraps app

Frontend (main.tsx):
  6. <ClerkProvider publishableKey={CLERK_PUBLISHABLE_KEY}>
       <BrowserRouter>
         <App />
       </BrowserRouter>
     </ClerkProvider>

Frontend (useAuth hook):
  7. const { isSignedIn, user, getToken } = useAuth()
  8. Get JWT token from Clerk

API Calls:
  9. fetch('/api/bookings', {
       headers: {
         'Authorization': 'Bearer ' + token
       }
     })

Backend (clerkMiddleware):
  10. @clerk/express verifies JWT
  11. Attaches user info to req.auth
  12. Route handler access: req.auth.userId

Protected Routes:
  13. All routes in server.ts have clerkMiddleware
  14. Optional: Additional auth checks in route handlers
```

## 🚀 Deployment Architecture

```
GitHub Repository
  │
  ├─ /frontend
  │   └─ Vercel → Static hosting (React SPA)
  │       └─ https://discovari.vercel.app
  │
  ├─ /backend
  │   └─ Vercel → Serverless functions
  │       └─ https://discovari-api.vercel.app
  │
  └─ Environment Variables (in Vercel Dashboard)
      ├─ SUPABASE_URL
      ├─ SUPABASE_ADMIN_KEY
      ├─ CLERK_SECRET_KEY
      ├─ OPENAI_API_KEY
      ├─ GROQ_API_KEY
      ├─ STRIPE_SECRET_KEY
      └─ GOOGLE_MAPS_API_KEY

External Services:
  ├─ Supabase (Database + Storage + Realtime)
  ├─ Clerk (Authentication)
  ├─ OpenAI (Vision API)
  ├─ Groq (Reasoning)
  ├─ Stripe (Payments)
  └─ Google Maps (Optional: Distance)
```

---

This architecture ensures:
✅ Separation of concerns (Frontend/Backend/Database)
✅ Secure authentication (Clerk + JWT)
✅ Real-time capabilities (Supabase Realtime)
✅ Scalable architecture (Serverless)
✅ Payment security (Stripe integration)
✅ AI integration (OpenAI + Groq)
