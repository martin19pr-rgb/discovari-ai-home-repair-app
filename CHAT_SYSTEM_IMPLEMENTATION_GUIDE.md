# Real-Time Chat & Messaging System Implementation Guide

## 🎯 Overview

Complete real-time chat system integrated with Discovari AI platform for homeowners and contractors to communicate before, during, and after repairs. Features include:

✅ Real-time message exchange
✅ File/image sharing (up to 10MB)
✅ AI-powered message analysis (categorizes issues, suggests actions)
✅ Conversation history & persistence
✅ Read receipts
✅ Unread message counts
✅ Support for multiple conversations per booking

---

## 📋 Implementation Checklist

### Phase 1: Database Migration (5 minutes)

- [ ] **Step 1**: Go to [Supabase Dashboard](https://app.supabase.com)
- [ ] **Step 2**: Select your project `dyfleovkrcczfgsujhop`
- [ ] **Step 3**: Navigate to **SQL Editor** (left sidebar)
- [ ] **Step 4**: Click **New Query**
- [ ] **Step 5**: Copy the entire content from `backend/db/chat_messaging_schema.sql`
- [ ] **Step 6**: Paste into Supabase SQL Editor
- [ ] **Step 7**: Click **Execute** (or Ctrl+Enter)
- [ ] **Step 8**: Verify success - "PostgreSQL query executed successfully"

**SQL Migration:**

```sql
-- Chat and Messaging System Database Schema
-- Run in Supabase SQL Editor
-- File: backend/db/chat_messaging_schema.sql

[Full SQL content will be executed in Supabase dashboard]
```

### Phase 2: Backend Setup (Already Complete ✅)

- [x] Chat routes created: `backend/routes/chat.ts`
- [x] Chat endpoints registered in `backend/server.ts`
- [x] AI analysis service created: `backend/services/aiService.ts`
- [x] File upload handling with multer configured
- [x] Real-time message syncing support

### Phase 3: Frontend Setup (Already Complete ✅)

- [x] Chat page created: `frontend/src/pages/chat.tsx`
- [x] Conversations list page: `frontend/src/pages/ChatConversationsList.tsx`
- [x] Chat routes added to App.tsx
- [x] Chat buttons integrated into:
  - [x] Bookings page (Schedule Appointment)
  - [x] Tracking page (Live tracking)
  - [x] Damage Report (Support chat)

---

## 🚀 API Endpoints

### Conversation Management

**GET `/api/chat/conversations`**

- Fetch all conversations for authenticated user
- Returns: Array of conversations with last message timestamp
- Authentication: Required (Bearer token)

**POST `/api/chat/conversations`**

- Create new conversation for a booking
- Request body: `{ bookingId, subject }`
- Returns: Created conversation object
- Authentication: Required

**PUT `/api/chat/conversations/:conversationId/close`**

- Close a conversation
- Returns: Updated conversation with status "closed"
- Authentication: Required

### Message Management

**GET `/api/chat/conversations/:conversationId/messages`**

- Fetch all messages in conversation with attachments
- Auto-marks messages as read for current user
- Returns: Array of messages with AI analysis
- Authentication: Required

**POST `/api/chat/conversations/:conversationId/messages`**

- Send new message with optional file upload
- Request body (FormData):
  - `message` (text, optional)
  - `file` (file, optional, max 10MB)
- Returns: Created message + AI analysis + file URLs
- Triggers AI analysis automatically
- Authentication: Required

**POST `/api/messages/:messageId/read`**

- Mark specific message as read
- Returns: Success confirmation
- Authentication: Required

### Utilities

**GET `/api/chat/unread-count`**

- Get total unread message count for user
- Returns: `{ unreadCount: number }`
- Authentication: Required

---

## 💡 AI Message Analysis

When a message is sent, the system automatically analyzes it using OpenAI/Groq:

```json
{
  "category": "plumbing leak",
  "urgency": "high",
  "actionItems": [
    "Turn off main water valve",
    "Place bucket under leak",
    "Document with photos"
  ],
  "requiredContractorSpecialty": ["plumber", "general"],
  "estimatedTimeToRespond": "30 minutes",
  "estimatedTimeOnsite": "2-3 hours",
  "possibleMaterials": ["drywall repair compound", "pipe fitting", "caulk"],
  "safetyConsiderations": [
    "Electrical hazard if near outlets",
    "Slippery floor risk"
  ],
  "summary": "Water leak from pipe joint, requires immediate valve shutoff and plumber evaluation"
}
```

The contractor sees this analysis before arriving, enabling better preparation.

---

## 📱 User Workflows

### Homeowner Workflow

1. **Initiate Chat**
   - From Bookings page: Click "Chat with Contractor"
   - From Tracking page: Click "Chat with Contractor"
   - From Damage Report: Click "Chat with Support"

2. **Send Message**
   - Type message describing issue
   - Optionally attach photo/document
   - AI automatically analyzes and summarizes

3. **View Contractor Response**
   - Real-time notifications when contractor replies
   - AI analysis shows in contractor message bubble
   - See attachment previews

4. **Close Conversation**
   - Click close button when repair complete
   - Archive conversation for records

### Contractor Workflow

1. **Receive Chat Request**
   - Notification: "New conversation: Roof leak in Louis Trichardt"
   - Navigate to `/messages` to view all conversations

2. **Review AI Analysis**
   - Before responding, see AI categorization:
     - Category: "Roofing leak"
     - Urgency: "High"
     - Required materials: [list]
     - Action items: [list]

3. **Send Response**
   - Confirm receipt with message
   - Ask clarifying questions
   - Share estimates or timeline
   - Upload before/after photos

4. **Resume Conversation**
   - Message history persists
   - Quick re-engagement after repair

---

## 🔧 File Upload Support

**Supported file types:**

- Images: `.jpg`, `.jpeg`, `.png`, `.gif`, `.webp`
- Documents: `.pdf`, `.doc`, `.docx`
- Maximum file size: 10MB

**File storage:**

- Location: Supabase Storage bucket `chat-attachments`
- Path structure: `{conversationId}/{timestamp}-{filename}`
- Public access enabled for preview/download

**Handled by:**

- Frontend: `chat.tsx` file picker
- Backend: Multer middleware + Supabase Storage
- Database: `chat_attachments` table schema

---

## 🔐 Data Privacy & Security

### Row-Level Security (RLS)

All chat tables have RLS enabled:

- `chat_conversations`: Only conversation participants (homeowner/contractor) can view/modify
- `chat_messages`: Only participants can read/send
- `chat_attachments`: Only conversation participants can access
- `chat_read_receipts`: Users can only manage their own read receipts

### Data Encryption

- Messages stored in PostgreSQL (Supabase handles encryption at rest)
- File uploads encrypted in Supabase Storage
- Bearer token authentication for all API calls

### Message Retention

- Messages permanently retained unless conversation deleted
- No automatic message deletion
- Users can manually close/archive conversations

---

## 📊 Database Schema

### Tables Created

**1. chat_conversations** (Parent table)

- `id`: UUID (Primary Key)
- `booking_id`: UUID (Foreign Key → bookings)
- `homeowner_id`: UUID (Foreign Key → users)
- `contractor_id`: UUID (Foreign Key → users)
- `subject`: TEXT
- `status`: TEXT ('active', 'closed', 'archived')
- `last_message_at`: TIMESTAMPTZ
- `created_at`, `updated_at`: TIMESTAMPTZ
- **Indexes**: booking_id, homeowner_id, contractor_id, status

**2. chat_messages** (Main message table)

- `id`: UUID (Primary Key)
- `conversation_id`: UUID (Foreign Key)
- `sender_id`: UUID (Foreign Key → users)
- `message_text`: TEXT
- `message_type`: TEXT ('text', 'image', 'file', 'system')
- `ai_analysis`: JSONB (Stores AI analysis result)
- `is_read`: BOOLEAN
- `created_at`: TIMESTAMPTZ
- **Indexes**: conversation_id, sender_id, is_read, created_at

**3. chat_attachments** (File metadata)

- `id`: UUID (Primary Key)
- `message_id`: UUID (Foreign Key)
- `file_url`: TEXT
- `file_name`: TEXT
- `file_type`: TEXT (MIME type)
- `file_size`: INTEGER
- `created_at`: TIMESTAMPTZ
- **Indexes**: message_id

**4. chat_read_receipts** (Tracking reads)

- `id`: UUID (Primary Key)
- `message_id`: UUID (Foreign Key)
- `user_id`: UUID (Foreign Key → users)
- `read_at`: TIMESTAMPTZ
- **Unique constraint**: (message_id, user_id)

---

## 🧪 Testing the Chat System

### Test Scenario: Homeowner Reports Leak → Contractor Responds

**Step 1: Create Damage Report**

- Navigate to `/damage/report`
- Upload photo of roof leak
- Click "Chat with Support"
- Confirm chat conversation created

**Step 2: Send Initial Message**

- Type: "Water dripping from ceiling near kitchen"
- Watch AI analysis appear in message bubble
- Verify urgency marked as "High"
- Confirm required contractor type is "Roofer"

**Step 3: Contractor Response**

- Login as contractor in another tab
- Go to `/messages` (Conversations list)
- See conversation: "Roof leak in Louis Trichardt"
- Click to open conversation
- View homeowner's message with AI analysis
- Click reply, send: "I can visit tomorrow at 9 AM. Estimated cost: R3,500"

**Step 4: Upload Supporting Materials**

- Homeowner attaches photo of damaged area
- Contractor attaches estimate PDF
- Both see file previews in chat
- Verify files appear under `/chat-attachments` in Supabase Storage

### Test Scenario: Schedule Booking → Access Chat

**Step 1: Select Contractor**

- Complete damage report
- View matching contractors
- Select contractor, go to `/bookings`

**Step 2: Access Chat Before Booking**

- From booking page, click "Chat with Contractor"
- Verify conversation existed or created
- Enable negotiation before confirmingappointment

**Step 3: Finalize Booking**

- Agree on timing in chat
- Return to booking page
- Confirm appointment
- Chat remains accessible from `/tracking/:bookingId`

---

## 🐛 Common Issues & Troubleshooting

### Issue: "Message not sending"

**Solution**:

1. Check network connection
2. Verify Bearer token is valid
3. Ensure file size < 10MB if uploading
4. Check backend logs for API errors

### Issue: "AI analysis not appearing"

**Solution**:

1. Verify OPENAI_API_KEY or GROQ_API_KEY is set
2. Check backend console for AI service errors
3. Message still sends without analysis (graceful fallback)
4. Try refreshing conversation

### Issue: "File upload fails"

**Solution**:

1. Verify file size < 10MB
2. Check file type is supported (.jpg, .pdf, etc.)
3. Ensure Supabase Storage bucket `chat-attachments` exists
4. Check browser console for CORS errors

### Issue: "Conversation not visible"

**Solution**:

1. User must be authenticated (check Bearer token)
2. User must be homeowner or contractor in booking
3. Check RLS policies in Supabase
4. Try creating new conversation explicitly

---

## 🚀 Next Steps

1. **Apply database migration** ← START HERE
2. **Test chat workflow** with sample conversation
3. **Monitor performance** - check message latency
4. **Gather user feedback** on chat UX
5. **Enhancement ideas**:
   - Voice message support (Web Audio API)
   - Message search/filtering
   - Conversation pinning/favoriting
   - Automated status notifications ("Contractor is typing...")
   - Integration with predictive maintenance alerts

---

## 📞 Support & Documentation

**Files related to chat system:**

- Backend: `backend/routes/chat.ts`
- Backend Service: `backend/services/aiService.ts`
- Frontend: `frontend/src/pages/chat.tsx`
- Frontend List: `frontend/src/pages/ChatConversationsList.tsx`
- Database: `backend/db/chat_messaging_schema.sql`
- Routes config: `frontend/src/App.tsx` (lines 362-371)

**To test locally:**

```bash
# Terminal 1: Start backend
cd backend
npm run dev

# Terminal 2: Start frontend
cd frontend
npm run dev

# Open browser
# http://localhost:5174
```

---

## ✅ Implementation Complete!

All components are ready. The only manual step remaining is applying the database migration in Supabase. Once complete, the full real-time chat system is operational!
