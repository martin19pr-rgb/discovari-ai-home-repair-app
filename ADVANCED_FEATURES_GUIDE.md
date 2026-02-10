# Advanced Features Implementation Guide

## Overview

This guide covers the implementation of enterprise-grade features for the home repair platform:

1. **Warranty & Insurance Management**
2. **AI-Driven Damage Diagnosis & Triage**
3. **Intelligent Contractor Matching**
4. **Predictive Maintenance Alerts**
5. **Enhanced Voice Assistant for Automation**

---

## Part 1: Warranty & Insurance System

### Database Setup

Run the migration SQL in Supabase Dashboard (SQL Editor):

```bash
# File: backend/db/warranty_insurance_schema.sql
# This creates:
# - warranty_plans & warranty_purchases tables
# - insurance_plans & insurance_policies tables
# - damage_assessments & contractor_match_scores tables
# - maintenance_predictions table
```

### Frontend Integration - Add to Booking Flow

In your checkout/booking component, add the warranty selection:

```typescript
import WarrantySelection from "@/components/WarrantySelection";
import InsuranceEnrollment from "@/components/InsuranceEnrollment";

export function BookingCheckout({ bookingId, customerId }) {
  return (
    <div className="space-y-6">
      {/* Existing booking details */}
      <ServiceDetails {...booking} />

      {/* Add warranty section */}
      <WarrantySelection
        bookingId={bookingId}
        customerId={customerId}
        onSelect={(planId, cost) => {
          console.log("Selected warranty:", planId, "Cost:", cost);
          // Update total cost in state
        }}
      />

      {/* Add insurance section */}
      <InsuranceEnrollment
        userId={customerId}
        onEnroll={(policyId, planName) => {
          console.log("Enrolled in:", planName);
        }}
      />

      {/* Payment button */}
      <PaymentButton totalAmount={totalCost} />
    </div>
  );
}
```

### API Endpoints

**Get Warranty Plans**

```bash
GET /api/warranty/plans
Response: WarrantyPlan[]
```

**Purchase Warranty**

```bash
POST /api/warranty/purchase
Body: {
  booking_id: string,
  plan_id: string,
  customer_id: string
}
Response: WarrantyPurchase
```

**Get Insurance Plans**

```bash
GET /api/insurance/plans?coverage_type=appliances
Response: InsurancePlan[]
```

**Enroll in Insurance**

```bash
POST /api/insurance/enroll
Body: {
  user_id: string,
  plan_id: string
}
Response: InsurancePolicy
```

---

## Part 2: AI-Driven Damage Diagnosis

### How It Works

1. User uploads damage image and description
2. OpenAI Vision API analyzes the image
3. System classifies severity (low/medium/high/critical)
4. Generates immediate actions and cost estimates
5. Stores assessment in database for contractor matching

### Implementation in Diagnosis Page

```typescript
import { analyzeDamageReport } from "@/services/aiDiagnosisService";

export function DiagnosisPage() {
  const [assessment, setAssessment] = useState<DamageAssessment | null>(null);

  const handleAnalyzeDamage = async (imageUrl: string, description: string) => {
    const result = await analyzeDamageReport(
      reportId,
      imageUrl,
      description
    );

    if (result) {
      setAssessment(result);

      // Show emergency alert if critical
      if (result.risk_level === "emergency") {
        showEmergencyAlert(result.immediate_actions);
      }
    }
  };

  return (
    <div>
      <ImageUploader onUpload={handleAnalyzeDamage} />

      {assessment && (
        <div>
          <SeverityBadge severity={assessment.severity} />
          <ImmediateActions actions={assessment.immediate_actions} />
          <CostEstimate min={assessment.estimated_cost_min} max={assessment.estimated_cost_max} />
          <SpecialistRecommendations specialists={assessment.recommended_specialists} />
        </div>
      )}
    </div>
  );
}
```

### Emergency Response System

When severity is "critical" or risk_level is "emergency":

```typescript
function showEmergencyAlert(actions: string[]) {
  return (
    <Alert variant="destructive">
      <AlertTriangle />
      <AlertTitle>⚠️ EMERGENCY SITUATION</AlertTitle>
      <AlertDescription>
        <ul>
          {actions.map(action => <li key={action}>{action}</li>)}
        </ul>
        <Button onClick={() => call911()}>Call Emergency Services</Button>
        <Button variant="outline" onClick={() => notifyInsurance()}>Notify Insurance</Button>
      </AlertDescription>
    </Alert>
  );
}
```

---

## Part 3: AI Contractor Matching & Auto-Booking

### How AI Matching Works

**Scoring Formula:**

```
Match Score = (
  0.25 × Location Score +
  0.35 × Expertise Score +
  0.15 × Availability Score +
  0.25 × Rating Score
)
```

### Implementation

```typescript
import { getAIMatchedContractors, autoBookAppointment } from "@/services/aiContractorMatchingService";

export function ContractorMatching({ assessmentId, userLocation }) {
  const [matches, setMatches] = useState<ContractorMatch[]>([]);

  useEffect(() => {
    const loadMatches = async () => {
      const contractors = await getAIMatchedContractors(
        assessmentId,
        userLocation,
        5 // Get top 5 matches
      );
      setMatches(contractors);
    };
    loadMatches();
  }, [assessmentId]);

  const handleAutoBook = async (contractorId: string) => {
    const bookingId = await autoBookAppointment(
      userId,
      contractorId,
      reportId,
      preferredTime // optional
    );

    if (bookingId) {
      showSuccess("Appointment automatically booked!");
      navigateToBooking(bookingId);
    }
  };

  return (
    <div className="space-y-4">
      <h3>🤖 AI-Matched Contractors</h3>
      {matches.map(match => (
        <ContractorCard
          key={match.contractor_id}
          contractor={match}
          matchScore={match.match_score}
          onAutoBook={handleAutoBook}
        />
      ))}
    </div>
  );
}
```

### Voice Command for Auto-Booking

In VoiceAssistant:

```typescript
if (userSaid("book contractor") || userSaid("schedule appointment")) {
  // Parse which contractor from previous context
  const selectedContractor = context.lastDisplayedContractor;

  if (selectedContractor) {
    const bookingId = await autoBookAppointment(...);
    speakResponse(`Appointment booked with ${selectedContractor.name} at ${appointmentTime}`);
  }
}
```

---

## Part 4: Predictive Maintenance Alerts

### Cron Job Integration

The backend automatically runs predictive analysis:

```typescript
// In cronJobService.ts
export function startPredictiveMaintenance Job(): cron.ScheduledTask {
  const job = cron.schedule("0 8 * * *", async () => {
    console.log("[CRON] Starting predictive maintenance analysis...");

    // Get all users
    const users = await getAllUsers();

    for (const user of users) {
      // Generate predictions based on service history
      const predictions = await generateMaintenancePredictions(user.id);

      // Send alerts for high urgency predictions
      for (const prediction of predictions) {
        if (prediction.urgency_level === "high" || prediction.urgency_level === "critical") {
          await sendMaintenanceAlert(user.id, prediction);
        }
      }
    }
  });
  return job;
}
```

### Frontend Display

```typescript
export function MaintenanceAlerts({ userId }) {
  const [predictions, setPredictions] = useState<MaintenancePrediction[]>([]);

  useEffect(() => {
    const loadPredictions = async () => {
      const data = await fetch(`/api/maintenance/predictions/${userId}`);
      setPredictions(await data.json());
    };
    loadPredictions();
  }, [userId]);

  return (
    <div className="space-y-2">
      {predictions.map(pred => (
        <Alert
          key={pred.id}
          variant={pred.urgency_level === "critical" ? "destructive" : "default"}
        >
          <AlertTitle>🔧 {pred.prediction_category}</AlertTitle>
          <AlertDescription>
            <p>{pred.recommended_action}</p>
            <p className="text-sm text-gray-600 mt-1">
              Timeline: {pred.predicted_timeline}
            </p>
            <p className="font-semibold">
              Est. Cost: ${(pred.estimated_cost / 100).toFixed(2)}
            </p>
            <Button size="sm" className="mt-2" onClick={() => scheduleService(pred)}>
              Schedule Service
            </Button>
          </AlertDescription>
        </Alert>
      ))}
    </div>
  );
}
```

---

## Part 5: Enhanced Voice Assistant

### Natural Language Command Parsing

```typescript
import OpenAI from "openai";

export async function parseVoiceCommand(transcript: string) {
  const response = await openai.chat.completions.create({
    model: "gpt-4",
    messages: [
      {
        role: "user",
        content: `
          Parse this voice command and determine the action:
          "${transcript}"
          
          Possible actions:
          - scan_damage: User wants to scan/photograph damage
          - match_contractor: User wants to find a contractor
          - book_appointment: User wants to schedule service
          - file_claim: User wants to file warranty/insurance claim
          - check_prediction: User wants to hear about maintenance predictions
          
          Respond with JSON:
          {
            "action": "action_name",
            "parameters": {...},
            "confidence": 0.0-1.0
          }
        `,
      },
    ],
    max_tokens: 200,
  });

  return JSON.parse(response.choices[0].message.content || "{}");
}

// Usage in VoiceAssistant
async function handleVoiceInput(transcript: string) {
  const command = await parseVoiceCommand(transcript);

  switch (command.action) {
    case "scan_damage":
      enableCameraAndCapture();
      break;

    case "match_contractor":
      showAIMatchedContractors();
      break;

    case "book_appointment":
      autoBookAppointment(command.parameters.contractor_id);
      break;

    case "file_claim":
      initiateClaimProcess();
      break;

    case "check_prediction":
      showMaintenancePredictions();
      break;
  }
}
```

### Voice Automation Example

```typescript
// Full workflow triggered by: "Scan damage and match contractor"
export async function autoScanAndMatch(imageData: Blob) {
  try {
    // Step 1: Upload image
    speak("Analyzing your damage...");
    const reportId = await uploadDamageReport(imageData);

    // Step 2: AI diagnosis
    const assessment = await analyzeDamageReport(reportId, imageUrl, "");
    speak(
      `I found ${assessment.damage_type} damage. Severity: ${assessment.severity}`,
    );

    // Step 3: Get AI matches
    const contractors = await getAIMatchedContractors(
      assessment.id,
      userLocation,
    );
    speak(`Found ${contractors.length} contractors near you`);

    // Step 4: Present top match
    const topMatch = contractors[0];
    speak(
      `Top recommendation: ${topMatch.contractor_name}, with ${topMatch.match_score * 100}% match`,
    );

    // Step 5: Ask for booking
    const userSaid = await listenForConfirmation("Ready to book?");
    if (userSaid === "yes") {
      const bookingId = await autoBookAppointment(
        topMatch.contractor_id,
        reportId,
      );
      speak(`Booked with ${topMatch.contractor_name} for ${appointmentTime}`);
    }
  } catch (error) {
    speak("Something went wrong. Please try again.");
  }
}
```

---

## Part 6: Testing the Complete Workflow

### Step-by-Step Testing

**1. Test Warranty Purchase**

```bash
curl -X POST http://localhost:5001/api/warranty/purchase \
  -H "Content-Type: application/json" \
  -d '{
    "booking_id": "test-booking-123",
    "plan_id": "premium-plan",
    "customer_id": "user-123"
  }'
```

**2. Test Damage Diagnosis**

```bash
curl -X POST http://localhost:5001/api/ai/analyze-damage \
  -H "Content-Type: application/json" \
  -d '{
    "report_id": "report-123",
    "image_url": "https://...",
    "description": "Water damage under kitchen sink"
  }'
```

**3. Test Contractor Matching**

```bash
curl -X GET "http://localhost:5001/api/contractors/match?assessment_id=assess-123&lat=40.7128&lon=-74.0060"
```

**4. Test Voice Command**

```typescript
// In browser console
const transcript = "scan damage and match contractor";
await parseVoiceCommand(transcript);
```

---

## Database Migrations

Before running the application, execute the warranty/insurance schema in Supabase:

```sql
-- Copy entire content from: backend/db/warranty_insurance_schema.sql
-- Paste into Supabase SQL Editor
-- Click RUN
```

---

## Environment Variables

Ensure these are in your `.env`:

```
OPENAI_API_KEY=sk-...
SUPABASE_URL=https://...
SUPABASE_SERVICE_ROLE_KEY=...
FRONTEND_URL=http://localhost:5173
PORT=5001
```

---

## Services Architecture

```
Backend/
├── services/
│   ├── warrantyService.ts          ✅ New - Warranty management
│   ├── insuranceService.ts         ✅ New - Insurance management
│   ├── aiDiagnosisService.ts       ✅ New - AI damage analysis
│   ├── aiContractorMatchingService.ts ✅ New - AI contractor matching
│   ├── predictiveMaintenanceEnhancedService.ts ✅ New - Predictive alerts
│   └── cronJobService.ts           ✅ Updated - Integrated new AI services
├── routes/
│   ├── warranty-insurance.ts       ✅ New - Warranty/Insurance API routes
│   └── contractors.ts              📝 To be updated - Add AI matching endpoint
└── server.ts                       ✅ Updated - Added new routes

Frontend/
├── components/
│   ├── WarrantySelection.tsx       ✅ New - Warranty UI component
│   ├── InsuranceEnrollment.tsx     ✅ New - Insurance UI component
│   ├── VoiceAssistant.tsx          📝 To be updated - Enhanced with AI commands
│   └── DamageAssessment.tsx        📝 To be updated - Integrate AI diagnosis
└── pages/
    └── contractor/
        └── ContractorStep1Profile.tsx 📝 To be updated - Add warranty/insurance selection
```

---

## Key Benefits

| Feature                | Benefit                                     | Similar To                    |
| ---------------------- | ------------------------------------------- | ----------------------------- |
| Warranty/Insurance     | Protects customers; increases trust         | HomeServe, 1-800-Claims       |
| AI Diagnosis           | 85% faster triage; automated categorization | Conduit AI, SurveySparrow     |
| Contractor Matching    | Reduces manual selection; better UX         | Housecall Pro, Angie's List   |
| Predictive Maintenance | Proactive alerts; prevents emergencies      | Josh.ai, SmartThings          |
| Voice Automation       | Hands-free operation; accessibility         | Siri, Alexa, Google Assistant |

---

## Next Steps

1. ✅ Create database schema
2. ✅ Implement backend services
3. ✅ Create API routes
4. ✅ Build frontend components
5. 📝 Integrate into booking flow
6. 📝 Update VoiceAssistant component
7. 📝 Add AI diagnosis endpoint
8. 📝 Test complete workflow
9. 📝 Deploy to production

---

## Support & Troubleshooting

### Issue: "Table not found" (PGRST205)

**Solution**: Run warranty_insurance_schema.sql in Supabase dashboard

### Issue: OpenAI Vision not working

**Solution**: Ensure OPENAI_API_KEY is set and account has vision API access

### Issue: Contractor matching returns empty

**Solution**: Ensure contractor_profiles table has data and location coordinates

### Issue: Voice commands not recognized

**Solution**: Check browser microphone permissions and OpenAI API quota

---

**Last Updated**: February 8, 2026
**Status**: Backend & Database Schema Complete ✅ | Frontend Components Ready ✅ | Integration In Progress 📝
