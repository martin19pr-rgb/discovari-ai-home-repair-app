-- Chat and Messaging System Database Schema
-- Run in Supabase SQL Editor

-- Chat conversations table
CREATE TABLE IF NOT EXISTS chat_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID REFERENCES bookings(id) ON DELETE CASCADE,
  homeowner_id UUID REFERENCES users(id) ON DELETE CASCADE,
  contractor_id UUID REFERENCES users(id) ON DELETE CASCADE,
  subject TEXT,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'closed', 'archived')),
  last_message_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Chat messages table
CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID REFERENCES chat_conversations(id) ON DELETE CASCADE NOT NULL,
  sender_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  message_text TEXT,
  message_type TEXT DEFAULT 'text' CHECK (message_type IN ('text', 'image', 'file', 'system')),
  ai_analysis JSONB,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- File attachments for chat
CREATE TABLE IF NOT EXISTS chat_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID REFERENCES chat_messages(id) ON DELETE CASCADE NOT NULL,
  file_url TEXT NOT NULL,
  file_name TEXT,
  file_type TEXT,
  file_size INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Chat read receipts
CREATE TABLE IF NOT EXISTS chat_read_receipts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID REFERENCES chat_messages(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  read_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(message_id, user_id)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_chat_conversations_booking_id ON chat_conversations(booking_id);
CREATE INDEX IF NOT EXISTS idx_chat_conversations_homeowner_id ON chat_conversations(homeowner_id);
CREATE INDEX IF NOT EXISTS idx_chat_conversations_contractor_id ON chat_conversations(contractor_id);
CREATE INDEX IF NOT EXISTS idx_chat_conversations_status ON chat_conversations(status);
CREATE INDEX IF NOT EXISTS idx_chat_messages_conversation_id ON chat_messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_sender_id ON chat_messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_is_read ON chat_messages(is_read);
CREATE INDEX IF NOT EXISTS idx_chat_messages_created_at ON chat_messages(created_at);
CREATE INDEX IF NOT EXISTS idx_chat_attachments_message_id ON chat_attachments(message_id);
CREATE INDEX IF NOT EXISTS idx_chat_read_receipts_user_id ON chat_read_receipts(user_id);

-- Enable Row Level Security
ALTER TABLE chat_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_read_receipts ENABLE ROW LEVEL SECURITY;

-- RLS Policies for chat_conversations
CREATE POLICY "Users can view own conversations" ON chat_conversations
  FOR SELECT USING (
    auth.uid()::text = homeowner_id::text OR 
    auth.uid()::text = contractor_id::text
  );

CREATE POLICY "Users can create own conversations" ON chat_conversations
  FOR INSERT WITH CHECK (
    auth.uid()::text = homeowner_id::text OR 
    auth.uid()::text = contractor_id::text
  );

-- RLS Policies for chat_messages
CREATE POLICY "Users can view messages in own conversations" ON chat_messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM chat_conversations 
      WHERE chat_conversations.id = conversation_id 
      AND (auth.uid()::text = chat_conversations.homeowner_id::text 
           OR auth.uid()::text = chat_conversations.contractor_id::text)
    )
  );

CREATE POLICY "Users can insert messages in own conversations" ON chat_messages
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM chat_conversations 
      WHERE chat_conversations.id = conversation_id 
      AND (auth.uid()::text = chat_conversations.homeowner_id::text 
           OR auth.uid()::text = chat_conversations.contractor_id::text)
    )
  );

-- RLS Policies for chat_attachments
CREATE POLICY "Users can view attachments in own conversations" ON chat_attachments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM chat_messages
      JOIN chat_conversations ON chat_messages.conversation_id = chat_conversations.id
      WHERE chat_attachments.message_id = chat_messages.id
      AND (auth.uid()::text = chat_conversations.homeowner_id::text 
           OR auth.uid()::text = chat_conversations.contractor_id::text)
    )
  );

-- RLS Policies for chat_read_receipts
CREATE POLICY "Users can manage own read receipts" ON chat_read_receipts
  FOR ALL USING (auth.uid()::text = user_id::text);
