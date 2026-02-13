import express from 'express';
import { Router } from 'express';
import { requireAuth } from '@clerk/express';
import multer from 'multer';
import { supabase } from '../supabase';
import { analyzeMessageWithAI } from '../services/aiService';
import { updateUserMetadata } from '../services/clerkAdminService';

const router = Router();

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({ 
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
});

// Get all conversations for current user
router.get('/conversations', requireAuth(), async (req, res) => {
  try {
    const userId = req.auth.userId;

    const { data: conversations, error } = await supabase
      .from('chat_conversations')
      .select(`
        *,
        booking:bookings(id, status, appointment_time),
        homeowner:users!homeowner_id(id, name, email),
        contractor:users!contractor_id(id, name, email),
        last_message:chat_messages(message_text, created_at)
      `)
      .or(`homeowner_id.eq.${userId},contractor_id.eq.${userId}`)
      .order('last_message_at', { ascending: false });

    if (error) throw error;

    res.json({ conversations });
  } catch (error) {
    console.error('Error fetching conversations:', error);
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to fetch conversations' });
  }
});

// Get specific conversation with messages
router.get('/conversations/:conversationId/messages', requireAuth(), async (req, res) => {
  try {
    const userId = req.auth.userId;
    const { conversationId } = req.params;

    // Verify user has access to conversation
    const { data: conversation, error: convError } = await supabase
      .from('chat_conversations')
      .select('*')
      .eq('id', conversationId)
      .single();

    if (convError || !conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    // Check if user is part of conversation
    if (conversation.homeowner_id !== userId && conversation.contractor_id !== userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // Fetch messages with attachments
    const { data: messages, error: msgError } = await supabase
      .from('chat_messages')
      .select(`
        *,
        attachments:chat_attachments(*),
        sender:users(id, name, email)
      `)
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });

    if (msgError) throw msgError;

    // Mark all messages as read for current user
    await supabase
      .from('chat_read_receipts')
      .insert(
        messages
          .filter(m => m.sender_id !== userId)
          .map(m => ({
            message_id: m.id,
            user_id: userId,
          }))
      );

    res.json({ messages });
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to fetch messages' });
  }
});

// Create new conversation for a booking
router.post('/conversations', requireAuth(), async (req, res) => {
  try {
    const userId = req.auth.userId;
    const { bookingId, subject } = req.body;

    if (!bookingId) {
      return res.status(400).json({ error: 'bookingId is required' });
    }

    // Get booking details to determine homeowner and contractor
    const { data: booking, error: bookingError } = await supabase
      .from('bookings')
      .select('homeowner_id, contractor_id')
      .eq('id', bookingId)
      .single();

    if (bookingError || !booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    // Verify user is part of booking
    if (booking.homeowner_id !== userId && booking.contractor_id !== userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // Create conversation
    const { data: conversation, error } = await supabase
      .from('chat_conversations')
      .insert({
        booking_id: bookingId,
        homeowner_id: booking.homeowner_id,
        contractor_id: booking.contractor_id,
        subject: subject || 'Booking Discussion',
        status: 'active',
      })
      .select()
      .single();

    if (error) throw error;

    res.status(201).json({ conversation });
  } catch (error) {
    console.error('Error creating conversation:', error);
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to create conversation' });
  }
});

// Send a message
router.post('/conversations/:conversationId/messages', requireAuth(), upload.single('file'), async (req, res) => {
  try {
    const userId = req.auth.userId;
    const { conversationId } = req.params;
    const { message } = req.body;

    if (!message && !req.file) {
      return res.status(400).json({ error: 'Message text or file is required' });
    }

    // Verify user has access to conversation
    const { data: conversation, error: convError } = await supabase
      .from('chat_conversations')
      .select('*')
      .eq('id', conversationId)
      .single();

    if (convError || !conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    if (conversation.homeowner_id !== userId && conversation.contractor_id !== userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    let fileUrl = null;
    let fileName = null;
    let fileType = null;
    const messageType = req.file ? 'file' : 'text';

    // Upload file to Supabase Storage if provided
    if (req.file) {
      const fileName = `${conversationId}/${Date.now()}-${req.file.originalname}`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('chat-attachments')
        .upload(fileName, req.file.buffer, {
          contentType: req.file.mimetype,
        });

      if (uploadError) throw uploadError;

      fileUrl = supabase.storage.from('chat-attachments').getPublicUrl(fileName).data.publicUrl;
    }

    // Analyze message with AI if it's text
    let aiAnalysis = null;
    if (message) {
      try {
        aiAnalysis = await analyzeMessageWithAI(message, conversation);
      } catch (aiError) {
        console.error('AI analysis failed:', aiError);
        // Continue without AI analysis
      }
    }

    // Create message
    const { data: newMessage, error: msgError } = await supabase
      .from('chat_messages')
      .insert({
        conversation_id: conversationId,
        sender_id: userId,
        message_text: message || null,
        message_type: messageType,
        ai_analysis: aiAnalysis,
      })
      .select()
      .single();

    if (msgError) throw msgError;

    // Add attachment if file was uploaded
    if (req.file && newMessage) {
      await supabase.from('chat_attachments').insert({
        message_id: newMessage.id,
        file_url: fileUrl,
        file_name: req.file.originalname,
        file_type: req.file.mimetype,
        file_size: req.file.size,
      });
    }

    // Update conversation's last_message_at
    await supabase
      .from('chat_conversations')
      .update({ last_message_at: new Date().toISOString() })
      .eq('id', conversationId);

    res.status(201).json({ 
      message: newMessage,
      fileUrl: fileUrl ? { url: fileUrl, name: fileName } : null,
      aiAnalysis,
    });
  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to send message' });
  }
});

// Mark message as read
router.post('/messages/:messageId/read', requireAuth(), async (req, res) => {
  try {
    const userId = req.auth.userId;
    const { messageId } = req.params;

    // Check if already read
    const { data: existing } = await supabase
      .from('chat_read_receipts')
      .select('*')
      .eq('message_id', messageId)
      .eq('user_id', userId)
      .single();

    if (!existing) {
      const { error } = await supabase
        .from('chat_read_receipts')
        .insert({
          message_id: messageId,
          user_id: userId,
        });

      if (error) throw error;
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Error marking message as read:', error);
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to mark message as read' });
  }
});

// Get unread message count
router.get('/unread-count', requireAuth(), async (req, res) => {
  try {
    const userId = req.auth.userId;

    const { data: messages, error } = await supabase
      .from('chat_messages')
      .select('id')
      .eq('is_read', false)
      .neq('sender_id', userId);

    if (error) throw error;

    res.json({ unreadCount: messages?.length || 0 });
  } catch (error) {
    console.error('Error fetching unread count:', error);
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to fetch unread count' });
  }
});

// Close conversation
router.put('/conversations/:conversationId/close', requireAuth(), async (req, res) => {
  try {
    const userId = req.auth.userId;
    const { conversationId } = req.params;

    // Verify user has access
    const { data: conversation, error: convError } = await supabase
      .from('chat_conversations')
      .select('*')
      .eq('id', conversationId)
      .single();

    if (convError || !conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    if (conversation.homeowner_id !== userId && conversation.contractor_id !== userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const { data: updated, error } = await supabase
      .from('chat_conversations')
      .update({ status: 'closed' })
      .eq('id', conversationId)
      .select()
      .single();

    if (error) throw error;

    res.json({ conversation: updated });
  } catch (error) {
    console.error('Error closing conversation:', error);
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to close conversation' });
  }
});

// ============================================
// VOICE ASSISTANT - Speech to Text Transcription
// ============================================

// POST /api/ai/transcribe - Convert voice to text using OpenAI Whisper
router.post('/transcribe', requireAuth(), upload.single('file'), async (req, res) => {
  try {
    const userId = req.auth.userId;

    if (!req.file) {
      return res.status(400).json({ error: 'No audio file provided' });
    }

    // Get OpenAI API key
    const openaiApiKey = process.env.OPENAI_API_KEY;
    if (!openaiApiKey) {
      console.error('OPENAI_API_KEY not configured');
      return res.status(500).json({ error: 'Voice service not configured' });
    }

    // Create FormData for OpenAI API
    const formData = new FormData();
    const audioBlob = new Blob([req.file.buffer], { type: 'audio/webm' });
    formData.append('file', audioBlob, 'audio.webm');
    formData.append('model', 'whisper-1');
    formData.append('language', 'en'); // Optional: specify English

    console.log('[transcribe] Sending audio to OpenAI Whisper API...');
    console.log('[transcribe] File size:', req.file.size, 'bytes');

    // Call OpenAI Whisper API
    const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${openaiApiKey}`,
      },
      body: formData as any,
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('[transcribe] OpenAI API error:', errorData);
      return res.status(response.status).json({
        error: errorData.error?.message || 'Failed to transcribe audio',
      });
    }

    const transcriptionData = await response.json();
    const transcript = transcriptionData.text || '';

    console.log('[transcribe] Successfully transcribed audio');
    console.log('[transcribe] Transcript:', transcript);

    // Log voice command for analytics (optional)
    try {
      await supabase.from('voice_command_logs').insert({
        user_id: userId,
        transcript,
        timestamp: new Date().toISOString(),
        ip_address: req.ip,
      });
    } catch (logError) {
      // Silently fail if logging doesn't work
      console.log('[transcribe] Note: Could not log voice command');
    }

    res.json({
      success: true,
      text: transcript,
      transcript, // Include both for compatibility
    });
  } catch (error) {
    console.error('[transcribe] Error transcribing audio:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to transcribe audio',
    });
  }
});

export default router;
