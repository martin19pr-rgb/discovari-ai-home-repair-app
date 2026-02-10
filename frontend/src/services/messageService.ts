import { supabase } from '../lib/supabaseClient';
import { Message } from '../lib/supabaseClient';

export const messageService = {
  // Create a new conversation
  async createConversation(participantIds: string[]): Promise<string> {
    const { data, error } = await supabase
      .from('conversations')
      .insert([{
        participants: participantIds,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }])
      .select()
      .single();

    if (error) {
      console.error('Error creating conversation:', error);
      throw error;
    }

    return data.id;
  },

  // Send a message
  async sendMessage(
    conversationId: string, 
    senderId: string, 
    content: string
  ): Promise<Message> {
    const { data, error } = await supabase
      .from('messages')
      .insert([
        {
          conversation_id: conversationId,
          sender_id: senderId,
          content,
          read: false,
        },
      ])
      .select()
      .single();

    if (error) {
      console.error('Error sending message:', error);
      throw error;
    }

    // Update conversation's updated_at
    await supabase
      .from('conversations')
      .update({ updated_at: new Date().toISOString() })
      .eq('id', conversationId);

    return data;
  },

  // Get messages for a conversation
  async getMessages(conversationId: string): Promise<Message[]> {
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });

    if (error) {
      console.error(`Error fetching messages for conversation ${conversationId}:`, error);
      throw error;
    }

    return data || [];
  },

  // Mark messages as read
  async markAsRead(messageIds: string[], userId: string): Promise<void> {
    const { error } = await supabase
      .from('messages')
      .update({ read: true })
      .in('id', messageIds)
      .neq('sender_id', userId); // Don't mark own messages as read

    if (error) {
      console.error('Error marking messages as read:', error);
      throw error;
    }
  },

  // Get user conversations
  async getUserConversations(userId: string) {
    const { data, error } = await supabase
      .from('conversations')
      .select(`
        id,
        participants,
        messages:messages!inner(*),
        user1:users!conversations_participant1_fkey(*),
        user2:users!conversations_participant2_fkey(*)
      `)
      .contains('participants', [userId]);

    if (error) {
      console.error(`Error fetching conversations for user ${userId}:`, error);
      throw error;
    }

    if (!data) return [];

    // Process the data to get the other participant's info
    return data.map((conv: any) => {
      const user1 = Array.isArray(conv.user1) ? conv.user1[0] : conv.user1;
      const user2 = Array.isArray(conv.user2) ? conv.user2[0] : conv.user2;
      const messages = Array.isArray(conv.messages) ? conv.messages : [];
      
      return {
        id: conv.id,
        otherUser: user1?.id === userId ? user2 : user1,
        lastMessage: messages[0],
        unreadCount: messages.filter((m: Message) => !m.read && m.sender_id !== userId).length,
      };
    });
  },

  // Subscribe to new messages
  subscribeToMessages(
    conversationId: string, 
    callback: (payload: any) => void
  ) {
    const subscription = supabase
      .channel(`messages:conversation_id=eq.${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => callback(payload)
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  },
};
