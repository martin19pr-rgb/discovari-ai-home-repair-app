# OpenAI Voice Assistant Setup Guide

## Overview
The Discovari AI application now integrates OpenAI's powerful APIs for:
- **Voice Recognition**: Convert speech to text using Whisper 🎤
- **AI Processing**: Process commands with GPT-4o-mini 🧠   
- **Text-to-Speech**: Natural sounding responses with TTS 🔊
- **Vision Analysis**: Analyze damage images with GPT-4 Vision 📸

## Quick Start

### 1. Get Your OpenAI API Key

1. Visit [OpenAI API Platform](https://platform.openai.com/api-keys)
2. Sign in or create an account
3. Generate a new API key
4. Copy the key (looks like: `sk_live_xxx...`)

### 2. Configure Backend

**File**: `backend/.env`

Add your OpenAI API key:
```env
OPENAI_API_KEY=sk_live_your_actual_key_here
```

### 3. Test the Setup

The voice assistant will now work on the dashboard after sign-in.

## Features

### Voice Commands
Users can say commands like:
- "Report damage in my plumbing"
- "Find contractors near me"
- "Track my booking"
- "Check payment status"

The AI will:
1. **Transcribe** the voice to text (Whisper)
2. **Process** the command (GPT-4o-mini)
3. **Respond** with voice (TTS)

### Damage Scanning
Users can:
1. Click "Scan Damage" button
2. Select an image of the damaged area
3. AI analyzes and provides damage assessment using GPT-4 Vision
4. Results displayed and spoken back

## API Endpoints

### Voice/Scan Processing
```
POST /api/ai/ai-process
Content-Type: multipart/form-data

Parameters:
- audio: File (audio recording or image)
- type: 'voice' | 'scan'

Response: audio/mpeg (voice mode) or JSON (scan mode)
```

Example using curl (voice):
```bash
curl -X POST http://localhost:5000/api/ai/ai-process \
  -F "audio=@recording.webm" \
  -F "type=voice" \
  --output response.mp3
```

## Key Components

### Frontend
- **VoiceAssistant.tsx**: Main component with recording & image upload
- Uses Web Speech API for transcription (backup)
- Sends to OpenAI backend for AI processing
- Plays back audio responses

### Backend
- **routes/ai.ts**: Express route for AI processing
- Handles voice, vision, and text processing
- Returns audio stream or JSON analysis

## Integration Points

The Voice Assistant is available:
1. **After Sign-In**: MobileNavSidebar includes voice access
2. **Dashboard Pages**: Can be embedded in homeowner/contractor dashboards  
3. **Report Damage Flow**: Scan physical damage with camera

## Cost Considerations

OpenAI charges per API call:
- **Whisper**: $0.02 per minute of audio
- **GPT-4o-mini**: $0.00015 per 1K input tokens, $0.0006 per 1K output
- **TTS**: $0.015 per 1K characters

Estimate: $0.05 - $0.15 per complete voice interaction

## Troubleshooting

### "OPENAI_API_KEY not configured"
- Check `backend/.env` has correct key
- Restart backend server
- Verify key is valid on OpenAI platform

### "Microphone not available"
- Check browser microphone permissions
- Allow on first prompt
- Supported browsers: Chrome, Edge, Safari

### "Service returning error audio"
- Check API key is active (not rate limited)
- Verify account has credits/billing enabled
- Check OpenAI API status page

## Security Notes

⚠️ **Never commit .env files to git**
- `.env` is in `.gitignore` (already configured)
- Keep API keys private
- Rotate keys periodically
- Monitor API usage on OpenAI dashboard

## Testing Without API Key

To test the UI without OpenAI:
1. Comment out the `OPENAI_API_KEY` in backend/.env
2. The voice buttons will show but return errors
3. Helps verify frontend structure

## Next Steps

1. ✅ Add OpenAI integration to other pages
2. ✅ Create voice command workflows (navigating between pages)
3. ✅ Add voice authentication flow
4. ✅ Implement contractor side voice features

## Support

For API questions: [OpenAI Documentation](https://platform.openai.com/docs)
