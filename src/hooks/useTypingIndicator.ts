import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface TypingUser {
  user_id: string;
  user_name: string;
}

export function useTypingIndicator(classId: string | null, groupNumber: number | undefined) {
  const { user, profile } = useAuth();
  const [typingUsers, setTypingUsers] = useState<TypingUser[]>([]);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isTypingRef = useRef(false);

  // Set up realtime presence for typing indicators
  useEffect(() => {
    if (!classId || groupNumber === undefined || !user?.id) return;

    const channelName = `typing-${classId}-${groupNumber}`;
    
    const channel = supabase.channel(channelName, {
      config: {
        presence: {
          key: user.id,
        },
      },
    });

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState();
        const typing: TypingUser[] = [];
        
        Object.entries(state).forEach(([userId, presences]) => {
          if (userId !== user.id && Array.isArray(presences) && presences.length > 0) {
            const presence = presences[0] as { is_typing?: boolean; user_name?: string };
            if (presence.is_typing) {
              typing.push({
                user_id: userId,
                user_name: presence.user_name || 'מישהו',
              });
            }
          }
        });
        
        setTypingUsers(typing);
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({
            is_typing: false,
            user_name: profile?.full_name || 'משתמש',
          });
        }
      });

    channelRef.current = channel;

    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      supabase.removeChannel(channel);
    };
  }, [classId, groupNumber, user?.id, profile?.full_name]);

  // Send typing indicator
  const setTyping = useCallback(async (isTyping: boolean) => {
    if (!channelRef.current || isTypingRef.current === isTyping) return;
    
    isTypingRef.current = isTyping;
    
    try {
      await channelRef.current.track({
        is_typing: isTyping,
        user_name: profile?.full_name || 'משתמש',
      });
    } catch (error) {
      console.error('Error updating typing status:', error);
    }
  }, [profile?.full_name]);

  // Handle input change - set typing and auto-clear after delay
  const handleTyping = useCallback(() => {
    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Set typing to true
    setTyping(true);

    // Auto-clear after 3 seconds of no typing
    typingTimeoutRef.current = setTimeout(() => {
      setTyping(false);
    }, 3000);
  }, [setTyping]);

  // Stop typing indicator
  const stopTyping = useCallback(() => {
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    setTyping(false);
  }, [setTyping]);

  return {
    typingUsers,
    handleTyping,
    stopTyping,
  };
}
