import { useState, useEffect, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from 'sonner';

export interface ChatMessage {
  id: string;
  class_id: string;
  group_number: number;
  sender_id: string;
  message: string;
  is_blocked: boolean;
  block_reason: string | null;
  created_at: string;
  sender_name?: string;
}

export function useGroupChat() {
  const { user, profile } = useAuth();
  const queryClient = useQueryClient();
  const [isSending, setIsSending] = useState(false);

  const classId = profile?.class_id;
  const groupNumber = profile?.group_number;

  // Fetch messages with sender names using RPC or direct join
  const { data: messages = [], isLoading } = useQuery({
    queryKey: ['group-chat', classId, groupNumber],
    queryFn: async (): Promise<ChatMessage[]> => {
      if (!classId || groupNumber === undefined) return [];

      // Get messages
      const { data, error } = await supabase
        .from('group_chat_messages')
        .select('*')
        .eq('class_id', classId)
        .eq('group_number', groupNumber)
        .eq('is_blocked', false)
        .order('created_at', { ascending: true });

      if (error) {
        console.error('Error fetching messages:', error);
        return [];
      }

      // Get all group members (including current user) for name mapping
      // Use the same query as useGroupMembers but include current user
      const { data: allGroupProfiles } = await supabase
        .from('profiles')
        .select('user_id, full_name')
        .eq('class_id', classId)
        .eq('group_number', groupNumber)
        .eq('is_active', true);

      const profileMap = new Map(allGroupProfiles?.map(p => [p.user_id, p.full_name]) || []);
      
      // Also add current user's name
      if (user?.id && profile?.full_name) {
        profileMap.set(user.id, profile.full_name);
      }

      return data.map(msg => ({
        ...msg,
        sender_name: profileMap.get(msg.sender_id) || 'משתמש לא ידוע',
      }));
    },
    enabled: !!classId && groupNumber !== undefined,
    refetchInterval: 5000, // Fallback polling
  });

  // Set up realtime subscription
  useEffect(() => {
    if (!classId || groupNumber === undefined) return;

    const channel = supabase
      .channel(`group-chat-${classId}-${groupNumber}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'group_chat_messages',
          filter: `class_id=eq.${classId}`,
        },
        (payload) => {
          const newMessage = payload.new as ChatMessage;
          if (newMessage.group_number === groupNumber && !newMessage.is_blocked) {
            queryClient.invalidateQueries({ queryKey: ['group-chat', classId, groupNumber] });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [classId, groupNumber, queryClient]);

  // Send message mutation
  const sendMessage = useCallback(async (messageText: string) => {
    if (!classId || groupNumber === undefined || !messageText.trim()) return false;

    setIsSending(true);
    try {
      const { data, error } = await supabase.functions.invoke('moderate-chat', {
        body: {
          message: messageText.trim(),
          class_id: classId,
          group_number: groupNumber,
        },
      });

      if (error) {
        console.error('Send message error:', error);
        toast.error('שגיאה בשליחת הודעה', { description: 'לא ניתן לשלוח, נסה שוב' });
        return false;
      }

      if (!data.approved) {
        toast.error('ההודעה נחסמה', { 
          description: data.reason || 'ההודעה לא עברה את בדיקת התוכן' 
        });
        return false;
      }

      // Refresh messages
      queryClient.invalidateQueries({ queryKey: ['group-chat', classId, groupNumber] });
      return true;
    } catch (err) {
      console.error('Send message error:', err);
      toast.error('שגיאה בשליחת הודעה', { description: 'לא ניתן לשלוח, נסה שוב' });
      return false;
    } finally {
      setIsSending(false);
    }
  }, [classId, groupNumber, queryClient]);

  return {
    messages,
    isLoading,
    isSending,
    sendMessage,
    isEnabled: !!classId && groupNumber !== undefined,
  };
}
