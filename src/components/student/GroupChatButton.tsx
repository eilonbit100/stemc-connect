import React, { useEffect } from 'react';
import { MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { GroupChat } from './GroupChat';
import { useAuth } from '@/hooks/useAuth';
import { useChatState } from '@/contexts/ChatContext';

export function GroupChatButton() {
  const { isChatOpen, setIsChatOpen } = useChatState();
  const { profile } = useAuth();

  // Reset chat state when component unmounts
  useEffect(() => {
    return () => setIsChatOpen(false);
  }, [setIsChatOpen]);

  // Only show for students with a group
  if (profile?.role !== 'student' || !profile?.group_number) {
    return null;
  }

  return (
    <>
      <Button
        onClick={() => setIsChatOpen(!isChatOpen)}
        className="fixed bottom-4 left-4 z-40 rounded-full h-14 w-14 shadow-lg"
        size="icon"
      >
        <MessageCircle className="h-6 w-6" />
      </Button>
      
      <GroupChat isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} />
    </>
  );
}
