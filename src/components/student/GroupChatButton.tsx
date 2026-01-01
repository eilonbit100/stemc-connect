import React, { useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { GroupChat } from './GroupChat';
import { useAuth } from '@/hooks/useAuth';

export function GroupChatButton() {
  const [isOpen, setIsOpen] = useState(false);
  const { profile } = useAuth();

  // Only show for students with a group
  if (profile?.role !== 'student' || !profile?.group_number) {
    return null;
  }

  return (
    <>
      <Button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-4 left-4 z-40 rounded-full h-14 w-14 shadow-lg"
        size="icon"
      >
        <MessageCircle className="h-6 w-6" />
      </Button>
      
      <GroupChat isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  );
}
