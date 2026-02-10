# Quick Start: AI Assistant Greeting + Feature Integration

**Goal**: Get the AI greeting working with all 6 services live in your app

**Time to Complete**: 15 minutes (if features already setup)

## Prerequisites

✅ AIAssistantGreeting.tsx created  
✅ Integrated into App.tsx  
✅ Clerk authentication configured  
✅ Frontend running on port 5173  
✅ Backend running on port 5001 (with warranty-insurance routes)  
✅ Database with warranty/insurance tables (optional for greeting to display)

## Phase 1: Test Greeting Display (5 mins)

### 1.1 Start Development Server

```bash
cd frontend
npm run dev
```

✓ App opens on http://localhost:5173

### 1.2 Test Greeting Visibility

```bash
# In browser DevTools Console:
localStorage.clear()
// or specifically:
localStorage.removeItem("greeting_<your_user_id>")
```

### 1.3 Sign In & Verify

1. Click "Sign In" button
2. Complete Clerk authentication
3. **EXPECTED**: Animated greeting modal should appear
4. **SUCCESS**: See all 6 services in carousel

### 1.4 Test Navigation

- ✓ Click dots to jump between services
- ✓ Use Previous/Next buttons
- ✓ Click service grid items
- ✓ Verify smooth animations
- ✓ Click "Get Started" to close

**Checkpoint**: If greeting appears and animates smoothly, Phase 1 ✅ COMPLETE

---

## Phase 2: Connect "Learn More" CTAs (5 mins)

Currently, "Learn More" shows a toast. Let's connect it to actual pages.

### 2.1 Update Navigation Handler

**File**: `frontend/src/components/AIAssistantGreeting.tsx`

**Find this code** (around line 80):

```typescript
const handleLearnMore = (serviceName: string) => {
  toast({
    title: "Coming Soon! 🚀",
    description: `${serviceName} will be featured in your first workflow.`,
  });
};
```

**Replace with**:

```typescript
const handleLearnMore = (serviceName: string) => {
  const navigate = useNavigate();

  const routes: Record<string, string> = {
    "Instant Damage Analysis": "/report",
    "AI Contractor Matching": "/matching",
    "Auto-Booking": "/bookings",
    "Warranty & Insurance": "/homeowner-dashboard",
    "Predictive Maintenance": "/homeowner-dashboard",
    "Voice Commands": "/messages",
  };

  const route = routes[serviceName];
  if (route) {
    handleClose(); // Close greeting first
    setTimeout(() => navigate(route), 300); // Navigate after close animation
  }
};
```

### 2.2 Add useNavigate Import

**At top of file**, add:

```typescript
import { useNavigate } from "react-router-dom";
```

✓ Now "Learn More" buttons navigate to actual features

**Checkpoint**: All CTAs should navigate to correct pages ✅

---

## Phase 3: Showcase Warranty & Insurance (3 mins)

The greeting shows Warranty & Insurance - make sure they're integrated!

### 3.1 Add WarrantySelection to Greeting

**Option A**: Pop up warranty card on click

```typescript
// In handleLearnMore for "Warranty & Insurance"
setShowWarrantyModal(true);
```

**Option B**: Navigate to dedicated page

```typescript
routes["Warranty & Insurance"] = "/warranty-insurance";
```

### 3.2 Add Components to Pages

**File**: `frontend/src/pages/HomeownerDashboard.tsx`

**Add WarrantySelection**:

```typescript
import WarrantySelection from "@/components/WarrantySelection";

// In JSX:
<WarrantySelection
  bookingId={currentBookingId}
  customerId={userId}
  onSelect={(planId) => {
    toast({ title: "✅ Warranty selected!", description: `Plan ID: ${planId}` })
  }}
/>
```

**Add InsuranceEnrollment**:

```typescript
import InsuranceEnrollment from "@/components/InsuranceEnrollment";

// In JSX:
<InsuranceEnrollment
  userId={userId}
  onEnroll={(planId) => {
    toast({ title: "✅ Insurance activated!", description: `Plan ID: ${planId}` })
  }}
/>
```

✓ Users can now see insurance/warranty UI when they click CTAs

**Checkpoint**: Insurance and warranty components render ✅

---

## Phase 4: Connect AI Services (2 mins)

Backend services are ready! Connect the endpoints to UI.

### 4.1 Damage Diagnosis

**File**: `frontend/src/pages/DamageReportPage.tsx`

**Add this after image upload**:

```typescript
const analyzeDamage = async (imageUrl: string, description: string) => {
  try {
    const response = await fetch("/api/diagnosis/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image_url: imageUrl, description }),
    });
    const assessment = await response.json();
    setDamageAssessment(assessment);
    toast({
      title: "🤖 Damage analyzed!",
      description: assessment.damage_type,
    });
  } catch (error) {
    toast({ title: "Error analyzing", description: error.message });
  }
};
```

### 4.2 Contractor Matching

**File**: `frontend/src/pages/ContractorMatchingPage.tsx`

**Add this**:

```typescript
const getMatchedContractors = async (
  assessmentId: string,
  location: string,
) => {
  try {
    const response = await fetch(
      `/api/contractor-matching?assessment_id=${assessmentId}&location=${location}`,
    );
    const contractors = await response.json();
    setContractors(contractors);
    toast({
      title: "✨ Top matches found!",
      description: `${contractors.length} contractors`,
    });
  } catch (error) {
    console.error("Matching error:", error);
  }
};
```

### 4.3 Predictive Maintenance

**File**: `frontend/src/pages/HomeownerDashboard.tsx`

**Add maintenance card**:

```typescript
const getPredictions = async (userId: string) => {
  try {
    const response = await fetch(`/api/maintenance/predictions?user_id=${userId}`);
    const predictions = await response.json();
    setPredictions(predictions);
  } catch (error) {
    console.error("Predictions error:", error);
  }
};

// In JSX:
<div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg">
  <h3 className="font-semibold text-yellow-900">🔮 AI Predictions</h3>
  {predictions.map(p => (
    <div key={p.id} className="text-sm text-yellow-800">
      {p.prediction_category} - {p.urgency_level} priority
    </div>
  ))}
</div>
```

✓ Backend endpoints now provide real data to UI

**Checkpoint**: All AI services returning data ✅

---

## Phase 5: Test Full Workflow (Auto-Run)

Once integrated, test the complete flow:

### 5.1 Fresh Sign-In Test

```bash
1. Clear localStorage
2. Quit browser completely
3. Reopen and go to app
4. Sign in with Clerk
5. Should see greeting immediately
```

**Expected**:

- Modal appears within 2 seconds
- All 6 services visible
- Navigation works smoothly

### 5.2 Feature Navigation Test

```bash
1. In greeting, click each service's "Learn More"
2. Should jump to corresponding page
3. Modal closes first
4. Page loads with relevant content
```

**Expected**:

- Damage > Goes to /report page
- Matching > Goes to /matching page
- Booking > Goes to /bookings page
- Insurance > Shows InsuranceEnrollment component
- Maintenance > Shows dashboard with predictions
- Voice > Goes to /messages page

### 5.3 Data Flow Test

```bash
1. On each page, test API calls
2. Check browser Network tab
3. Verify requests to /api/* endpoints
```

**Expected**:

- 200 OK responses
- Correct JSON data
- No 404 errors

✓ Complete workflow functioning end-to-end

**Checkpoint**: Full feature integration working ✅

---

## Phase 6: Polish & Deploy (Optional)

### 6.1 Add Analytics Tracking

```typescript
// In handleLearnMore
analytics.track("greeting_service_selected", {
  service: serviceName,
  action: "learn_more",
});
```

### 6.2 Add Success Metrics

```typescript
// Toast messages showing automation
toast({
  title: "🤖 Automating your repair",
  description: "Finding best contractors...",
});
```

### 6.3 Test on Mobile

- Open http://localhost:5173 on phone
- Sign in
- Verify greeting is responsive
- Test navigation on touch device

### 6.4 Performance Check

```bash
# DevTools > Lighthouse
# Run performance audit
# Target: 90+ score
```

✓ Polished, performant, production-ready

**Checkpoint**: Ready to deploy! 🚀

---

## Verification Checklist

- [ ] AIAssistantGreeting.tsx file exists
- [ ] Imported in App.tsx
- [ ] Wrapped in `<SignedIn>` tag
- [ ] Greeting appears after sign-in
- [ ] All 6 services display correctly
- [ ] Carousel navigation works
- [ ] "Learn More" CTAs navigate to pages
- [ ] WarrantySelection renders
- [ ] InsuranceEnrollment renders
- [ ] Backend API endpoints respond
- [ ] No TypeScript errors
- [ ] Responsive on mobile
- [ ] localStorage persists greeting preference
- [ ] Toast notifications work
- [ ] Images/icons load correctly

## Troubleshooting

**Greeting doesn't appear**

```bash
# Check 1: useAuth() hook
console.log(useAuth())
# Should show: { user: {...}, isSignedIn: true }

# Check 2: Component mounted
console.log(document.querySelector('[data-greeting]'))
# Should find element

# Check 3: localStorage
localStorage.getItem("greeting_" + useAuth().user?.id)
# Should be "true" after first view
```

**Animations stutter**

```bash
# Disable animations temporarily
# Comment out: transition-all duration-300
# Retest to isolate issue
```

**CTAs don't navigate**

```bash
# Check useNavigate is imported
# Check route paths exist in router
# Test: navigate("/report") manually in console
```

**Styling looks broken**

```bash
# Verify Tailwind CSS is imported
# Check @/components/ui imports exist
# Run: npm install (refresh dependencies)
```

## Support Resources

- **Clerk Docs**: https://clerk.com/docs/references/react
- **Lucide Icons**: https://lucide.dev
- **Tailwind CSS**: https://tailwindcss.com
- **React Router**: https://reactrouter.com

## Success Metrics

Once deployed, measure:

- 📊 **Adoption**: % of new users who see greeting
- 🎯 **Engagement**: Average services viewed per user (target: 3+)
- 🔗 **Conversion**: % clicking "Learn More" (target: 60%+)
- ⏱️ **Time**: Average time in greeting (target: 30-60 seconds)
- 👥 **Feature Usage**: % trying each feature within 7 days

## Summary

You now have:

✅ Beautiful AI greeting that runs automatically  
✅ All 6 services showcased with navigation  
✅ CTAs connected to actual feature pages  
✅ Backend APIs ready to send real data  
✅ UI components (warranty, insurance) rendering  
✅ Complete end-to-end workflow functioning

**Next Stop**: Deploy to production! 🚀

---

**Questions?** Check the detailed guides:

- `AI_ASSISTANT_GREETING_GUIDE.md` - Full feature documentation
- `ADVANCED_FEATURES_GUIDE.md` - Feature implementation details
- `IMPLEMENTATION_CHECKLIST.md` - Complete deployment checklist
