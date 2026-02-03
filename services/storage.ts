
import { Message, ChatSession, Role } from '../types';
import { supabase } from './supabase';

// Helper to convert DB message to App message
const mapDbMessageToApp = (dbMsg: any): Message => ({
  id: dbMsg.id,
  role: dbMsg.role as Role,
  content: dbMsg.content,
  // Fix: The database column 'sources' is used to store the serialized 'responses' array.
  // We must map it to 'responses' as 'sources' is not a valid property on the Message type.
  responses: dbMsg.sources ? JSON.parse(dbMsg.sources) : undefined
});

export const getChatSessions = async (): Promise<ChatSession[]> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from('chat_sessions')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching sessions:', error);
      return [];
    }

    return data.map((s: any) => ({
      id: s.id,
      title: s.title,
      date: s.created_at,
      preview: s.preview
    }));
  } catch (e) {
    console.error('Network or Auth error fetching sessions:', e);
    return [];
  }
};

export const getChat = async (sessionId: string): Promise<Message[]> => {
  try {
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Error fetching messages:', error);
      return [];
    }

    return data.map(mapDbMessageToApp);
  } catch (e) {
    console.error('Network error fetching messages:', e);
    return [];
  }
};

export const saveMessage = async (sessionId: string, message: Message) => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Use maybeSingle() to avoid error if row doesn't exist
    const { data: sessionData, error: sessionError } = await supabase
      .from('chat_sessions')
      .select('id')
      .eq('id', sessionId)
      .maybeSingle();

    if (!sessionData && !sessionError) {
      await createSession(sessionId, message.content.slice(0, 30), message.content.slice(0, 50) + '...');
    }

    const { error } = await supabase.from('messages').insert({
      id: message.id,
      session_id: sessionId,
      role: message.role,
      content: message.content,
      // Fix: message.sources does not exist. Use message.responses instead and save to the 'sources' column.
      sources: message.responses ? JSON.stringify(message.responses) : null,
      user_id: user.id
    });

    if (error) console.error('Error saving message:', error);
  } catch (e) {
    console.error('Failed to save message due to network/auth error:', e);
  }
};

export const createSession = async (id: string, title: string, preview: string) => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase.from('chat_sessions').insert({
      id,
      user_id: user.id,
      title,
      preview
    });

    if (error) console.error('Error creating session:', error);
  } catch (e) {
    console.error('Failed to create session:', e);
  }
};

export const checkRateLimit = async (): Promise<boolean> => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return false;

      const today = new Date();
      today.setHours(0,0,0,0);

      const { count, error } = await supabase
          .from('messages')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', user.id)
          .eq('role', 'user')
          .gte('created_at', today.toISOString());
      
      if (error) {
          console.error("Rate limit check failed", error);
          return true; // Fail safe - allow messaging if check fails
      }

      return (count || 0) < 50;
    } catch (e) {
      return true; // Fail safe
    }
};
