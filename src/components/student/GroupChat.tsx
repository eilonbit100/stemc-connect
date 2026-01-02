import React, { useState, useRef, useEffect } from 'react';
import { Send, MessageCircle, X, Loader2, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useGroupChat, ChatMessage } from '@/hooks/useGroupChat';
import { useGroupMembers } from '@/hooks/useGroupMembers';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface GroupChatProps {
  isOpen: boolean;
  onClose: () => void;
}

function ChatMessageItem({ message, isOwn }: { message: ChatMessage; isOwn: boolean }) {
  return (
    <div className={cn(
      "flex flex-col max-w-[80%] mb-3",
      isOwn ? "ml-auto items-end" : "mr-auto items-start"
    )}>
      {!isOwn && (
        <span className="text-xs text-muted-foreground mb-1 px-2">
          {message.sender_name}
        </span>
      )}
      <div className={cn(
        "rounded-2xl px-4 py-2 text-sm",
        isOwn 
          ? "bg-primary text-primary-foreground rounded-br-md" 
          : "bg-muted rounded-bl-md"
      )}>
        {message.message}
      </div>
      <span className="text-[10px] text-muted-foreground mt-1 px-2">
        {new Date(message.created_at).toLocaleTimeString('he-IL', { 
          hour: '2-digit', 
          minute: '2-digit' 
        })}
      </span>
    </div>
  );
}

export function GroupChat({ isOpen, onClose }: GroupChatProps) {
  const { user, profile } = useAuth();
  const { messages, isLoading, isSending, sendMessage, isEnabled } = useGroupChat();
  const { data: groupMembers = [] } = useGroupMembers();
  const [inputValue, setInputValue] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto scroll to bottom on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  const handleSend = async () => {
    if (!inputValue.trim() || isSending) return;
    
    const text = inputValue;
    setInputValue('');
    
    const success = await sendMessage(text);
    if (!success) {
      // Restore input if failed
      setInputValue(text);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 w-80 sm:w-96 bg-card border rounded-2xl shadow-2xl flex flex-col max-h-[70vh] overflow-hidden animate-in slide-in-from-bottom-4 duration-300">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b bg-primary/5">
        <div className="flex items-center gap-2">
          <MessageCircle className="h-5 w-5 text-primary" />
          <div>
            <h3 className="font-semibold">צ'אט קבוצתי</h3>
            {profile?.group_number && (
              <span className="text-xs text-muted-foreground">קבוצה {profile.group_number}</span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {/* Group Members */}
          <div className="flex items-center -space-x-2 rtl:space-x-reverse">
            {groupMembers.slice(0, 3).map((member) => (
              <Tooltip key={member.user_id}>
                <TooltipTrigger asChild>
                  <Avatar className="h-7 w-7 border-2 border-background cursor-pointer">
                    <AvatarFallback className="text-xs bg-secondary text-secondary-foreground">
                      {member.full_name?.charAt(0) || '?'}
                    </AvatarFallback>
                  </Avatar>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{member.full_name}</p>
                </TooltipContent>
              </Tooltip>
            ))}
            {groupMembers.length > 3 && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Avatar className="h-7 w-7 border-2 border-background cursor-pointer">
                    <AvatarFallback className="text-xs bg-muted text-muted-foreground">
                      +{groupMembers.length - 3}
                    </AvatarFallback>
                  </Avatar>
                </TooltipTrigger>
                <TooltipContent>
                  <div className="space-y-1">
                    {groupMembers.slice(3).map((member) => (
                      <p key={member.user_id}>{member.full_name}</p>
                    ))}
                  </div>
                </TooltipContent>
              </Tooltip>
            )}
            {/* Current user */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Avatar className="h-7 w-7 border-2 border-primary cursor-pointer">
                  <AvatarFallback className="text-xs bg-primary text-primary-foreground">
                    {profile?.full_name?.charAt(0) || 'א'}
                  </AvatarFallback>
                </Avatar>
              </TooltipTrigger>
              <TooltipContent>
                <p>{profile?.full_name} (את/ה)</p>
              </TooltipContent>
            </Tooltip>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 p-4" ref={scrollRef}>
        {!isEnabled ? (
          <div className="flex items-center justify-center h-32 text-muted-foreground text-sm text-center">
            הצ'אט זמין רק לתלמידים בקבוצה
          </div>
        ) : isLoading ? (
          <div className="flex items-center justify-center h-32">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex items-center justify-center h-32 text-muted-foreground text-sm text-center">
            אין הודעות עדיין.<br />היו הראשונים לכתוב! 💬
          </div>
        ) : (
          <div className="space-y-1">
            {messages.map((msg) => (
              <ChatMessageItem 
                key={msg.id} 
                message={msg} 
                isOwn={msg.sender_id === user?.id}
              />
            ))}
          </div>
        )}
      </ScrollArea>

      {/* Input */}
      {isEnabled && (
        <div className="p-3 border-t bg-background">
          <div className="flex gap-2">
            <Input
              ref={inputRef}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="כתבו הודעה..."
              disabled={isSending}
              className="flex-1"
              dir="rtl"
            />
            <Button 
              onClick={handleSend} 
              disabled={!inputValue.trim() || isSending}
              size="icon"
            >
              {isSending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </div>
          <p className="text-[10px] text-muted-foreground mt-2 text-center">
            ההודעות נבדקות אוטומטית לשמירה על שיח הולם
          </p>
        </div>
      )}
    </div>
  );
}
