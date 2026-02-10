# Voice Assistant Integration Guide

## Quick Integration (5 minutes)

### Option 1: Add to HomeownerDashboard (Compact)

**File**: `frontend/src/pages/HomeownerDashboard.tsx`

```tsx
import VoiceAssistant from "@/components/VoiceAssistant";

// In your component return JSX, add:
<div className="fixed bottom-6 right-6 z-40">
  <VoiceAssistant
    isCompact={true}
    onCommand={(command, transcript) => {
      const lower = transcript.toLowerCase();

      if (lower.includes("damage") || lower.includes("report")) {
        navigate("/report");
      } else if (lower.includes("contractor") || lower.includes("find")) {
        navigate("/matching");
      } else if (lower.includes("booking") || lower.includes("track")) {
        navigate("/bookings");
      } else if (lower.includes("payment") || lower.includes("pay")) {
        navigate("/payment-history");
      }
    }}
    autoSpeak={false}
    greeting="Hi! How can I help with your home repairs?"
  />
</div>;
```

### Option 2: Add to Page Header (Visible)

**File**: Any dashboard page

```tsx
<header className="flex justify-between items-center">
  <h1>Dashboard</h1>
  <VoiceAssistant
    isCompact={false}
    className="w-full max-w-md"
    autoSpeak={true}
    greeting="Welcome back! What would you like to do?"
  />
</header>
```

### Option 3: Modal/Dialog (Professional)

```tsx
import { Dialog, DialogContent } from "@/components/ui/dialog";
import VoiceAssistant from "@/components/VoiceAssistant";

const [voiceOpen, setVoiceOpen] = useState(false);

<Dialog open={voiceOpen} onOpenChange={setVoiceOpen}>
  <DialogContent>
    <VoiceAssistant onCommand={handleCommand} />
  </DialogContent>
</Dialog>;
```

## API Response Handling

The AI returns smart responses:

```typescript
// Voice mode - returns audio you can play
const audioBlob = await fetch("/api/ai/ai-process").then((r) => r.blob());
const audio = new Audio(URL.createObjectURL(audioBlob));
audio.play();

// Scan mode - returns JSON analysis
const result = await fetch("/api/ai/ai-process").then((r) => r.json());
// result = { analysis: "Assessment of the damage..." }
```

## Custom Voice Commands

Modify the system prompt in `backend/routes/ai.ts` to add custom behavior:

```typescript
const systemPrompt = `You are Discovari AI, a helpful home repair assistant.

User context:
- ${user?.role === "homeowner" ? "Homeowner" : "Contractor"}
- Location: ${user?.location}

Help users with:
1. Reporting damage → Suggest "Report Damage"
2. Finding contractors → Suggest "Find Contractors"  
3. Tracking jobs → Suggest "Track Booking"
4. Payments → Suggest "Payment History"

Custom behaviors:
- If damage mentions urgency (ASAP, urgent, emergency), suggest immediate contractor search
- If user mentions budget constraints, remind about quote system
- For contractor users, suggest job features instead

Keep responses brief (50 words max) and friendly.`;
```

## Navigation Patterns

Connect voice commands to app navigation:

```typescript
// Pattern 1: Keyword-based routing
const voiceRouting = {
  "report|damage|repair|problem": "/report",
  "contractor|find|expert|help": "/matching",
  "track|booking|appointment|service": "/bookings",
  "message|chat|contact": "/messages",
  "payment|pay|invoice|quote": "/payment-history",
};

function handleVoiceCommand(transcript: string) {
  for (const [keywords, route] of Object.entries(voiceRouting)) {
    if (new RegExp(keywords).test(transcript.toLowerCase())) {
      navigate(route);
      break;
    }
  }
}

// Pattern 2: State-based navigation
function handleCommand(command: string, transcript: string) {
  if (command === "voice") {
    if (transcript.includes("emergency")) {
      navigate("/matching?urgent=true");
    } else if (transcript.includes("schedule")) {
      navigate("/bookings?action=new");
    }
  }
}
```

## Mobile Optimization

For mobile-first design:

```tsx
<VoiceAssistant
  isCompact={isMobile}
  className={isMobile ? "fixed bottom-4 right-4" : "max-w-2xl"}
  autoSpeak={isMobile} // Don't auto-speak on mobile to save data
/>
```

## Error Handling

```typescript
<VoiceAssistant
  onCommand={(command, transcript) => {
    try {
      processCommand(transcript);
    } catch (error) {
      toast({
        title: "Voice Command Error",
        description: `Could not process: ${error.message}`,
        variant: "destructive"
      });
    }
  }}
/>
```

## Testing Flow

1. **Say a command**:
   - "I need to report water damage in my kitchen"
2. **AI responds with action**:
   - "I understand. Let me help you report that damage."
3. **UI navigates**:
   - App goes to `/report` page
4. **User fills form**:
   - Pre-populated with "water damage" + "kitchen" if desired

## Additional Features

### Pre-fill Report with Voice Data

```typescript
// After voice command
const [reportData, setReportData] = useState({
  damageType: extractDamageType(transcript),
  location: extractLocation(transcript),
  urgency: extractUrgency(transcript),
});
```

### Voice Authentication

```typescript
router.post("/api/ai/voice-auth", async (req, res) => {
  // Use voice pattern + text to verify user identity
  // Return session token
});
```

### Contractor Features

For contractors in MobileNavSidebar or dashboard:

```typescript
const contractorVoiceCommands = [
  "Accept current job",
  "Update location",
  "Send quote update",
  "Mark as complete",
  "Call homeowner",
];
```

## Monitoring & Analytics

Track voice commands:

```typescript
// Log all voice interactions
const logVoiceCommand = useCallback(
  (transcript: string, result: string) => {
    analytics.track("voice_command", {
      timestamp: new Date(),
      transcript,
      result,
      user_id: user?.id,
      intent: determineIntent(transcript),
    });
  },
  [user?.id],
);
```

## Common Issues & Solutions

### Issue: No microphone access

**Solution**: Check browser permissions → Settings → Microphone → Allow

### Issue: AI doesn't understand

**Solution**: Speak clearly, one command at a time, avoid background noise

### Issue: Response takes too long

**Solution**: Normal (1-3 seconds), check API quota on OpenAI dashboard

### Issue: App doesn't navigate

**Solution**: Ensure `onCommand` handler includes your navigation logic

---

**Ready?** Add your OpenAI key to `backend/.env` and start testing! 🚀
