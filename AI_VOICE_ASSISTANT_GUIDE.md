# 🎙️ AI Voice Assistant - Complete Implementation Guide

## 📦 What's Included

Your AI Voice Assistant is a **production-ready** system for voice-controlled interactions:

- ✅ Real-time speech recognition (Web Speech API)
- ✅ AI intent classification (Groq)
- ✅ Voice-driven navigation (React Router)
- ✅ Consent management (GDPR compliant)
- ✅ South African English support
- ✅ Error handling & privacy controls

---

## 🚀 Quick Integration (2 minutes)

### 1. Add Hook to App

```tsx
// src/App.tsx
import { useVoiceAssistant } from "@/hooks/useVoiceAssistant";
import { FloatingMicButton } from "@/components/FloatingMicButton";

function App() {
  const voice = useVoiceAssistant({
    enableGroq: true,
    language: "en-ZA"
  });

  return (
    <>
      <YourAppRoutes />
      <FloatingMicButton {...voice.state} onToggle={voice.toggleListening} />
    </>
  );
}
```

### 2. Set API Key

```env
# backend/.env
GROQ_API_KEY=gsk_your_key_from_console_groq_com
```

### 3. Test

```bash
npm run dev
# Click microphone button → Say "Show me contractors"
```

---

## 🏗️ Architecture

### High-Level Data Flow

```
User speaks
    ↓
Web Speech API (browser)
    ↓
Captures audio stream
    ↓
Convert to text (transcript)
    ↓
Send to Groq AI (backend)
    ↓
Groq analyzes: "Show contractors"
Returns: { intention: "navigate", action: "go_to_matching" }
    ↓
React Router navigates to /matching
    ↓
User sees contractors page
```

---

## 📁 Files Structure

```
frontend/src/
│
├── hooks/
│   └── useVoiceAssistant.ts
│       ├─ Manages mic state
│       ├─ Handles Web Speech API
│       ├─ Calls Groq API
│       └─ Returns: { state, toggleListening, requestConsent }
│
├── components/
│   ├── FloatingMicButton.tsx
│   │   ├─ Visual mic button
│   │   ├─ Shows listening state
│   │   ├─ Displays transcript
│   │   └─ Handles consent dialog
│   │
│   ├── VoiceTranscript.tsx (optional)
│   │   └─ Shows user's spoken text in real-time
│   │
│   └── VoiceAssistant.tsx
│       └─ Full voice interface with chat history
│
├── services/
│   ├── groqService.ts
│   │   ├─ API call to Groq
│   │   ├─ Intent parsing
│   │   └─ Error handling
│   │
│   └── speechRecognitionService.ts
│       ├─ Web Speech API wrapper
│       ├─ Fallback for unsupported browsers
│       └─ Microphone permission handling
│
└── contexts/
    └── VoiceContext.tsx (optional)
        └─ Global voice state management
```

---

## 🔌 API Reference

### useVoiceAssistant Hook

**Configuration:**

```typescript
const voice = useVoiceAssistant({
  // Behavior
  autoStart?: boolean;                    // Start listening on mount
  enableGroq?: boolean;                   // Use AI for intent detection
  language?: "en-US" | "en-ZA" | "en-GB"; // Language code
  wakeWord?: string;                      // Default: "hey discovari"
  timeout?: number;                       // Auto-stop after N milliseconds
  
  // Privacy
  requiresConsent?: boolean;              // Show consent dialog
  maxRecordingTime?: number;              // Max seconds to record
});
```

**Return Value:**

```typescript
{
  // State
  state: {
    isListening: boolean;         // Mic is active?
    isProcessing: boolean;        // Sending to Groq?
    isSpeaking: boolean;          // Playing audio response?
    transcript: string;           // User's words
    intention: string;            // Parsed action type
    confidence: number;           // 0-1 confidence score
    error?: string;               // Error message if failed
    permissions: {
      microphone: boolean;
      notification: boolean;
    };
  };
  
  // Methods
  toggleListening: () => void;              // Start/stop listening
  requestConsent: () => Promise<boolean>;   // Show consent dialog
  clearTranscript: () => void;              // Reset text
  setLanguage: (lang: string) => void;      // Change language
}
```

---

## 🎤 Supported Intents

Groq analyzes speech and returns these intents:

### Navigation Intents

```typescript
// Intent: navigate_page
"Show me the dashboard"
"Go to damage report"
"Find contractors"
→ Navigates to corresponding page
```

### Form Intents

```typescript
// Intent: fill_form
"My address is 123 Main Street"
"The damage is a leaking pipe"
→ Fills form field with extracted data
```

### Confirmation Intents

```typescript
// Intent: confirm_action
"Yes, book them"
"Proceed with payment"
→ Executes pending action
```

### Scroll Intents

```typescript
// Intent: scroll_page
"Scroll down"
"Show me more"
→ Scrolls page
```

---

## 🛠️ Custom Integration Examples

### Example 1: Voice-Enabled Report Form

```tsx
import { useVoiceAssistant } from "@/hooks/useVoiceAssistant";
import { useForm } from "react-hook-form";

function DamageReportForm() {
  const { register, setValue } = useForm();
  const voice = useVoiceAssistant({ 
    autoStart: true,
    enableGroq: true 
  });

  useEffect(() => {
    if (voice.state.transcript && voice.state.intention === "fill_form") {
      // Auto-fill from voice
      setValue("damageDescription", voice.state.transcript);
    }
  }, [voice.state.transcript, voice.state.intention]);

  return (
    <form>
      <label>Describe the damage:</label>
      <textarea {...register("damageDescription")} />
      
      <div>
        {voice.state.isListening && <p>🎙️ Listening...</p>}
        {voice.state.transcript && <p>You said: {voice.state.transcript}</p>}
      </div>

      <button type="button" onClick={voice.toggleListening}>
        {voice.state.isListening ? "Stop Recording" : "Describe with Voice"}
      </button>
    </form>
  );
}
```

---

### Example 2: Voice-Triggered Actions

```tsx
function ContractorSelection({ contractors }) {
  const voice = useVoiceAssistant({ enableGroq: true });

  const handleVoiceCommand = () => {
    if (voice.state.intention === "confirm_action") {
      // "Book contractor 1" → Book first contractor
      const match = voice.state.transcript.match(/\d+/);
      const index = match ? parseInt(match[0]) - 1 : 0;
      bookContractor(contractors[index]);
    }
  };

  useEffect(() => {
    if (!voice.state.isProcessing && voice.state.intention) {
      handleVoiceCommand();
    }
  }, [voice.state.intention]);

  return (
    <div>
      <p>Current input: {voice.state.transcript}</p>
      {contractors.map((c, i) => (
        <Card key={c.id}>
          <h3>#{i + 1}. {c.name}</h3>
          <p>Rating: {c.rating}⭐</p>
        </Card>
      ))}
      
      <button onClick={voice.toggleListening}>
        {voice.state.isListening ? "🔴 Listening" : "🎙️ Voice Select"}
      </button>
    </div>
  );
}
```

---

### Example 3: Conversational Assistant

```tsx
function ConversationalAssistant() {
  const voice = useVoiceAssistant({ 
    autoStart: true,
    continuous: true,
    wakeWord: "hey discovari"
  });
  
  const [messages, setMessages] = useState<Message[]>([]);

  useEffect(() => {
    if (voice.state.isSpeaking === false && voice.state.transcript) {
      // User finished speaking
      processUserInput(voice.state.transcript);
    }
  }, [voice.state.isSpeaking]);

  const processUserInput = async (text: string) => {
    // Add user message
    setMessages(prev => [...prev, { role: "user", text }]);
    
    // Get AI response from backend
    const response = await fetch("/api/voice-chat", {
      method: "POST",
      body: JSON.stringify({ message: text, context: messages }),
    });
    
    const { reply } = await response.json();
    setMessages(prev => [...prev, { role: "assistant", text: reply }]);
    
    // Speak the response
    speak(reply);
  };

  return (
    <div>
      <div className="chat-history">
        {messages.map((msg, i) => (
          <div key={i} className={msg.role}>
            {msg.text}
          </div>
        ))}
      </div>
      
      <div>
        Status: {voice.state.isListening ? "🎙️" : voice.state.isProcessing ? "⏳" : "🔇"}
      </div>
    </div>
  );
}
```

---

## 🔒 Privacy & Compliance

### GDPR Compliance

```typescript
// Consent dialog automatically shown
// Users can see what's recorded
// Data deleted after processing
// Option to disable microphone
```

### Consent Flow

```
User clicks mic
    ↓
(If first time or requiresConsent=true)
Show consent dialog:
  "This app will record your voice.
   Data is processed by Groq AI.
   You can withdraw consent anytime."
    ↓
User clicks "I Agree"
    ↓
Request browser microphone permission
    ↓
Start listening
```

---

## ⚙️ Environment Variables

### Backend Setup

```bash
# backend/.env
GROQ_API_KEY=gsk_YOUR_KEY_HERE

# Get from: https://console.groq.com
```

### Frontend Setup

```bash
# frontend/.env (optional)
VITE_VOICE_LANGUAGE=en-ZA
VITE_GROQ_MAX_TOKENS=500
VITE_VOICE_TIMEOUT=30000
```

---

## 🚀 Deployment

### Local Development

```bash
cd frontend
npm run dev

# In another terminal:
cd backend
npm run dev

# Open http://localhost:5173
```

### Production Deployment

```bash
# 1. Set environment variables in hosting platform
GROQ_API_KEY=gsk_...

# 2. Build frontend
npm run build

# 3. Deploy to Vercel/Netlify
vercel deploy
```

**Important**: Microphone access requires HTTPS in production!

---

## 🐛 Debugging

### Enable Debug Logging

```typescript
const voice = useVoiceAssistant({
  debug: true  // Logs all state changes to console
});
```

### Check Browser Support

```typescript
const supportsWebSpeech = 
  'webkitSpeechRecognition' in window || 
  'SpeechRecognition' in window;

if (!supportsWebSpeech) {
  console.warn("Browser doesn't support Web Speech API");
}
```

### Monitor API Calls

```typescript
// Check Groq API logs
fetch("/api/voice/debug").then(r => r.json());
```

---

## 📊 Performance

### Optimizations

- Lazy-load Groq API calls
- Debounce transcript updates
- Cancel old API requests if new speech detected
- Cache language models

### Typical Latency

| Step | Time |
|------|------|
| Speech capture | Real-time |
| Network to Groq | 100-500ms |
| Intent parsing | 500-1500ms |
| Navigation | <100ms |
| **Total** | **1-2 seconds** |

---

## 🔄 Migration from Old System

If you had a different voice system:

```typescript
// Old (if any)
// Remove old voice components

// New
import { useVoiceAssistant } from "@/hooks/useVoiceAssistant";
import { FloatingMicButton } from "@/components/FloatingMicButton";

// That's it! Drop-in replacement.
```

---

## 📞 Support & Resources

| Topic | Link |
|-------|------|
| Quick Start | [VOICE_ASSISTANT_QUICKSTART.md](VOICE_ASSISTANT_QUICKSTART.md) |
| Examples | [VOICE_ASSISTANT_INTEGRATION_EXAMPLE.md](VOICE_ASSISTANT_INTEGRATION_EXAMPLE.md) |
| Architecture | [VOICE_ASSISTANT_COMPLETE_SUMMARY.md](VOICE_ASSISTANT_COMPLETE_SUMMARY.md) |
| Groq Docs | https://console.groq.com/docs |
| Web Speech API | https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API |

---

## ✅ Checklist

Before going to production:

- [ ] Set GROQ_API_KEY in .env
- [ ] Test microphone on target browsers
- [ ] Test with different accents/languages
- [ ] Verify HTTPS is enabled
- [ ] Test consent dialog displays
- [ ] Monitor API usage limits
- [ ] Test error states
- [ ] Get user feedback

---

**Version**: 1.0.0 | **Status**: ✅ Production Ready | **Last Updated**: January 2026
