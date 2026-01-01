import { useState, useEffect, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { useToast } from './use-toast';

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
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isSending, setIsSending] = useState(false);

  const classId = profile?.class_id;
  const groupNumber = profile?.group_number;

  // Fetch messages
  const { data: messages = [], isLoading } = useQuery({
    queryKey: ['group-chat', classId, groupNumber],
    queryFn: async (): Promise<ChatMessage[]> => {
      if (!classId || groupNumber === undefined) return [];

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

      // Get sender names
      const senderIds = [...new Set(data.map(m => m.sender_id))];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, full_name')
        .in('user_id', senderIds);

      const profileMap = new Map(profiles?.map(p => [p.user_id, p.full_name]) || []);

      return data.map(msg => ({
        ...msg,
        sender_name: profileMap.get(msg.sender_id) || 'משתמש',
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
        toast({
          title: 'שגיאה',
          description: 'לא ניתן לשלוח את ההודעה',
          variant: 'destructive',
        });
        return false;
      }

      if (!data.approved) {
        toast({
          title: 'ההודעה נחסמה',
          description: data.reason || 'ההודעה לא עברה את בדיקת התוכן',
          variant: 'destructive',
        });
        return false;
      }

      // Refresh messages
      queryClient.invalidateQueries({ queryKey: ['group-chat', classId, groupNumber] });
      return true;
    } catch (err) {
      console.error('Send message error:', err);
      toast({
        title: 'שגיאה',
        description: 'לא ניתן לשלוח את ההודעה',
        variant: 'destructive',
      });
      return false;
    } finally {
      setIsSending(false);
    }
  }, [classId, groupNumber, queryClient, toast]);

  return {
    messages,
    isLoading,
    isSending,
    sendMessage,
    isEnabled: !!classId && groupNumber !== undefined,
  };
}
