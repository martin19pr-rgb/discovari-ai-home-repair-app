# Voice Assistant - Complete System Summary

## 📋 System Architecture

```
┌─────────────────────────────────────────┐
│        React Frontend (src/)            │
│  ┌───────────────────────────────────┐  │
│  │  useVoiceAssistant Hook           │  │
│  │  ├─ Web Speech API                │  │
│  │  ├─ Microphone input              │  │
│  │  ├─ 30-second auto-timeout        │  │
│  │  └─ Wake-word detection           │  │
│  └───────────────────────────────────┘  │
│  ┌───────────────────────────────────┐  │
│  │  FloatingMicButton Component      │  │
│  │  ├─ Visual feedback               │  │
│  │  ├─ Consent management            │  │
│  │  └─ Error display                 │  │
│  └───────────────────────────────────┘  │
└──────────────┬──────────────────────────┘
               │ Audio stream
               ▼
┌─────────────────────────────────────────┐
│    Groq API (AI Reasoning)              │
│  ├─ Intent classification              │
│  ├─ Context understanding              │
│  ├─ Multi-step planning                │
│  └─ Error recovery                     │
└──────────────┬──────────────────────────┘
               │ Parsed intent
               ▼
┌─────────────────────────────────────────┐
│    Action Router                        │
│  ├─ Navigation (React Router)           │
│  ├─ Form filling (React Hook Form)      │
│  ├─ API calls                           │
│  └─ Event triggering                    │
└─────────────────────────────────────────┘
```

---

## 🎤 Speech Recognition Flow

```
1. User clicks mic button
   ↓
2. Browser requests microphone permission
   ↓
3. Web Speech API starts listening
   ↓
4. Audio captured in real-time
   ↓
5. Transcript sent to Groq API
   ↓
6. Groq returns: { intention, parameters, action }
   ↓
7. App executes action (navigate, submit, call API)
   ↓
8. Auto-stop after 30 seconds or manual stop
```

---

## 🧠 Intent Classification (Groq)

Groq analyzes the transcript and returns:

```json
{
  "intention": "navigate_page",
  "action": "go_to_matching",
  "parameters": {
    "page": "/matching",
    "context": "looking for contractors"
  },
  "confidence": 0.95
}
```

### Supported Intents

| Intent           | Example               | Result                  |
| ---------------- | --------------------- | ----------------------- |
| `navigate_page`  | "Show me contractors" | `navigate("/matching")` |
| `fill_form`      | "My address is..."    | Update form field       |
| `submit_form`    | "Send this"           | Submit form             |
| `confirm_action` | "Yes, book them"      | Execute callback        |
| `cancel_action`  | "Never mind"          | Reset state             |
| `scroll_page`    | "Scroll down"         | `window.scrollBy()`     |

---

## 📁 File Structure

```
frontend/src/
├── hooks/
│   └── useVoiceAssistant.ts        ← Main hook
├── components/
│   ├── FloatingMicButton.tsx       ← Floating UI
│   └── VoiceTranscript.tsx         ← Show transcript
├── services/
│   ├── groqService.ts             ← Groq API client
│   └── speechRecognitionService.ts ← Web Speech wrapper
└── contexts/
    └── VoiceContext.tsx            ← Global state (optional)
```

---

## 🔧 Configuration Options

```typescript
interface VoiceConfig {
  // Behavior
  autoStart?: boolean; // Start on mount (default: false)
  timeout?: number; // Auto-stop after N ms (default: 30000)

  // Speech Recognition
  language?: string; // "en-US" | "en-ZA" | "en-GB" (default: "en-US")
  continuous?: boolean; // Keep listening even after phrase (default: false)
  interimResults?: boolean; // Show partial results (default: true)

  // AI Reasoning
  enableGroq?: boolean; // Use Groq for intent (default: true)
  wakeWord?: string; // Phrase to activate (default: "hey discovari")
  groqModel?: string; // "mixtral-8x7b-32768" (default)

  // Privacy
  requiresConsent?: boolean; // Show privacy dialog (default: true)
  maxRecordingTime?: number; // Stop after N seconds (default: 60000)
}
```

---

## 🚀 Usage Patterns

### Pattern 1: Auto-Launch Mic

```typescript
const voice = useVoiceAssistant({ autoStart: true });
// Mic starts listening when component mounts
```

### Pattern 2: Always-On Assistant

```typescript
const voice = useVoiceAssistant({
  autoStart: true,
  continuous: true,
  wakeWord: "hey discovari", // Listens until wake word
});
```

### Pattern 3: Form Voice Input

```typescript
const voice = useVoiceAssistant({ enableGroq: true });
// Automatically fills form fields based on speech
```

### Pattern 4: Command Recognition

```typescript
const voice = useVoiceAssistant({ language: "en-ZA" });
voice.state.intention; // "navigate_page", "submit_form", etc.
```

---

## 📊 State Management

### Listener States

```
┌─────────────┐
│   IDLE      │  No listening
└──────┬──────┘
       │ User clicks mic
       ▼
┌─────────────┐
│ LISTENING   │  Capturing audio
└──────┬──────┘
       │ Speech ends or timeout
       ▼
┌─────────────┐
│ PROCESSING  │  Sending to Groq
└──────┬──────┘
       │ Got response
       ▼
┌─────────────┐
│   READY     │  Waiting for next action
└─────────────┘
```

### Transcript States

```typescript
voice.state = {
  isListening: boolean;      // Currently capturing?
  isProcessing: boolean;     // Sending to Groq?
  isSpeaking: boolean;       // Voice output playing?
  transcript: string;        // User's words
  intention: string;         // Parsed action
  confidence: number;        // 0-1 confidence score
  error?: string;            // Error message if failed
};
```

---

## 🔐 Privacy & Consent

### Consent Flow

```
1. User interacts with voice feature
   ↓
2. If requiresConsent=true:
   - Show consent dialog
   - Explain data collection
   - Get explicit approval
   ↓
3. Request browser microphone permission
   ↓
4. Start listening
```

### Data Handling

- **On-device**: Transcript processing (optional)
- **To Groq**: Only the transcript text
- **Storage**: No persistent storage in browser
- **Deletion**: Auto-clears after 30 seconds

---

## ✨ Key Features

✅ **Real-time Transcription**

- Continuous audio-to-text during speaking
- Interim results for immediate feedback

✅ **AI Intent Recognition**

- Groq understands context
- Supports multi-step actions
- Learns from conversation history

✅ **Wake-Word Detection**

- Optional "hey discovari" trigger
- Reduces unwanted listening

✅ **Error Recovery**

- Automatic retry on failed requests
- User-friendly error messages
- Fallback to manual input

✅ **Accessibility**

- Screen reader compatible
- Voice feedback support
- Keyboard-accessible controls

---

## 🛠️ Deployment

### Backend Requirements

```env
# .env
GROQ_API_KEY=gsk_your_key_here
```

### Frontend Build

```bash
npm run build
# Bundles voice assets automatically
```

### Production Checklist

- [ ] Set GROQ_API_KEY in production
- [ ] Test microphone on target devices
- [ ] Verify HTTPS (required for microphone)
- [ ] Test on mobile browsers
- [ ] Verify consent dialog displays
- [ ] Monitor Groq API usage

---

## 📈 Analytics & Monitoring

### Track Voice Usage

```typescript
const voice = useVoiceAssistant({...});

useEffect(() => {
  if (voice.state.intention) {
    analytics.track("voice_command", {
      intention: voice.state.intention,
      confidence: voice.state.confidence,
      timestamp: new Date(),
    });
  }
}, [voice.state.intention]);
```

---

## 🐛 Troubleshooting

### Microphone Not Working

1. Check browser permissions
2. Verify HTTPS on production
3. Test with `navigator.mediaDevices.getUserMedia()`

### No Transcription

1. Speak clearly and closer to mic
2. Check microphone volume
3. Verify language setting matches

### Groq API Errors

1. Verify API key in .env
2. Check API quota limits
3. Review Groq API status

### Intention Not Recognized

1. Use simpler commands
2. Check Groq model output
3. Add custom intent handler

---

## 📚 Related Documentation

- [Quick Start](VOICE_ASSISTANT_QUICKSTART.md) - 5-minute setup
- [Integration Examples](VOICE_ASSISTANT_INTEGRATION_EXAMPLE.md) - 4 patterns
- [Full API Guide](AI_VOICE_ASSISTANT_GUIDE.md) - Complete reference
- [System Architecture](ARCHITECTURE.md) - Full system design

---

## 🚀 Next Steps

1. **Start Small**: Use Pattern 1 (Floating Mic)
2. **Test Locally**: `npm run dev`
3. **Add to Pages**: Integrate into key workflows
4. **Monitor**: Track usage and refine intents
5. **Optimize**: Custom Groq prompts for your domain

---

**Version**: 1.0.0  
**Last Updated**: January 2026  
**Status**: ✅ Production Ready
