# Quick Start: Backend API Integration

## 🚀 One-Minute Setup

### 1. Backend Environment
Create `backend/.env`:
```
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ADMIN_KEY=your-service-role-key
CLERK_SECRET_KEY=your-clerk-secret-key
OPENAI_API_KEY=sk-...
GROQ_API_KEY=your-groq-api-key
STRIPE_SECRET_KEY=sk_test_...
FRONTEND_URL=http://localhost:5173
```

### 2. Start Backend
```bash
cd backend
npm install
npm run dev
```
✅ Server runs on `http://localhost:5000`

### 3. Frontend Already Connected
All API calls in `frontend/src/api/homeowner.ts` automatically connect to:
- `POST /api/ai/analyze` → Damage analysis
- `POST /api/pricing/estimate` → Price quotes
- `POST /api/contractors/nearby` → Contractor matching
- `POST /api/bookings` → Create bookings
- `POST /api/payments/intent` → Stripe payment
- `POST /api/ratings` → Submit ratings

### 4. Test Flow
1. Open `http://localhost:5173` (Frontend)
2. Sign in with Clerk
3. Report damage → See diagnosis → Find contractors → Book → Pay → Rate

## 📝 API Endpoints Ready

| Endpoint | Method | Frontend Call |
|----------|--------|---------------|
| `/api/ai/analyze` | POST | `homeownerApi.damage.analyzeDamage()` |
| `/api/pricing/estimate` | POST | `homeownerApi.damage.getPricing()` |
| `/api/contractors/nearby` | POST | `homeownerApi.contractors.getNearbyContractors()` |
| `/api/bookings` | POST | `homeownerApi.bookings.createBooking()` |
| `/api/bookings/:id` | GET | `homeownerApi.bookings.getBooking()` |
| `/api/payments/intent` | POST | `homeownerApi.payment.createPaymentIntent()` |
| `/api/payments/confirm` | POST | `homeownerApi.payment.confirmPayment()` |
| `/api/ratings` | POST | `homeownerApi.ratings.submitRating()` |

## 🔑 Key Features

✅ **AI Analysis** - OpenAI Vision for damage detection
✅ **Price Estimation** - Severity-based calculations  
✅ **Contractor Matching** - Location & rating filtering
✅ **Booking Management** - Real-time status tracking
✅ **Payment Processing** - Stripe integration (test mode)
✅ **Rating System** - Post-job feedback
✅ **Authentication** - Clerk integration
✅ **Database** - Supabase (Postgres + Realtime)

## 🧪 Test a Request

```bash
# Analyze damage
curl -X POST http://localhost:5000/api/ai/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "imageUrl": "https://example.com/damage.jpg",
    "description": "Broken pipe",
    "location": "Johannesburg"
  }'

# Get nearby contractors
curl -X POST http://localhost:5000/api/contractors/nearby \
  -H "Content-Type: application/json" \
  -d '{
    "location": "Sandton",
    "type": "Plumbing",
    "radius": 50
  }'
```

## 📚 Full Documentation

- `BACKEND_API_GUIDE.md` - Complete API reference
- `INTEGRATION_COMPLETE.md` - Architecture & workflow
- `backend/routes/*.ts` - Endpoint implementations
- `frontend/src/api/homeowner.ts` - Frontend client

## 🚨 Troubleshooting

**Backend won't start?**
```bash
# Check Node/npm versions
node --version  # Should be 18+
npm --version   # Should be 8+

# Rebuild
rm -rf node_modules package-lock.json
npm install
npm run build
npm run dev
```

**Type errors?**
```bash
npx tsc --noEmit
```

**CORS issues?**
- Make sure `FRONTEND_URL=http://localhost:5173` in `.env`
- Restart backend after env changes

## ✅ Verification Checklist

- [ ] Backend runs on http://localhost:5000
- [ ] Health check: `curl http://localhost:5000/health`
- [ ] Frontend loads on http://localhost:5173
- [ ] Can sign in with Clerk
- [ ] Can navigate through all pages
- [ ] API calls are working (check browser console)

## 🎯 Next Phase

Once running locally:
1. Connect real Supabase database
2. Add contractor data
3. Implement Google Maps distance calculation
4. Deploy to Vercel (backend + frontend)
5. Set up Stripe webhooks
6. Enable production auth

---

**Need help?** Check `BACKEND_API_GUIDE.md` for detailed endpoint documentation.
