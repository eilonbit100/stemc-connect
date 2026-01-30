import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { Send, MessageCircle, X, Loader2, Users, Ban, Circle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useGroupChat, ChatMessage } from '@/hooks/useGroupChat';
import { useGroupMembers, GroupMember } from '@/hooks/useGroupMembers';
import { useOnlinePresence } from '@/hooks/useOnlinePresence';
import { useChatBans } from '@/hooks/useChatBans';
import { useTypingIndicator } from '@/hooks/useTypingIndicator';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { EmojiPicker } from './EmojiPicker';

const MAX_MESSAGE_LENGTH = 500;

interface GroupChatProps {
  isOpen: boolean;
  onClose: () => void;
}

// Color palette for avatars based on name - softer, more modern colors
const avatarColors = [
  'bg-gradient-to-br from-blue-400 to-blue-600',
  'bg-gradient-to-br from-emerald-400 to-emerald-600',
  'bg-gradient-to-br from-violet-400 to-violet-600',
  'bg-gradient-to-br from-amber-400 to-orange-500',
  'bg-gradient-to-br from-pink-400 to-rose-500',
  'bg-gradient-to-br from-cyan-400 to-teal-500',
  'bg-gradient-to-br from-indigo-400 to-indigo-600',
  'bg-gradient-to-br from-fuchsia-400 to-fuchsia-600',
];

function getAvatarColor(name: string | null): string {
  if (!name) return avatarColors[0];
  const charCode = name.charCodeAt(0) || 0;
  return avatarColors[charCode % avatarColors.length];
}

function formatMessageDate(dateStr: string): string {
  const date = new Date(dateStr);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (date.toDateString() === today.toDateString()) {
    return 'היום';
  } else if (date.toDateString() === yesterday.toDateString()) {
    return 'אתמול';
  } else {
    return date.toLocaleDateString('he-IL', { 
      day: 'numeric', 
      month: 'short' 
    });
  }
}

const DateSeparator = React.forwardRef<HTMLDivElement, { date: string }>(
  ({ date }, ref) => (
    <div ref={ref} className="flex items-center justify-center my-5">
      <div className="bg-slate-700/80 backdrop-blur-sm border border-slate-600/50 px-4 py-1.5 rounded-full text-[11px] font-medium text-slate-300 shadow-sm">
        {formatMessageDate(date)}
      </div>
    </div>
  )
);
DateSeparator.displayName = 'DateSeparator';

// Format last seen time
function formatLastSeen(dateStr: string | null, isOnline: boolean): string {
  if (isOnline) return 'מחובר/ת עכשיו';
  if (!dateStr) return 'טרם התחבר/ה';
  
  const date = new Date(dateStr);
  const now = new Date();
  const diffMinutes = Math.floor((now.getTime() - date.getTime()) / 60000);
  
  if (diffMinutes < 1) return 'הרגע';
  if (diffMinutes < 60) return `לפני ${diffMinutes} דקות`;
  
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `לפני ${diffHours} שעות`;
  
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'אתמול';
  if (diffDays < 7) return `לפני ${diffDays} ימים`;
  
  return date.toLocaleDateString('he-IL', { day: 'numeric', month: 'short' });
}

// Member avatar with popover
interface MemberAvatarProps {
  member: {
    user_id: string;
    full_name: string | null;
    last_seen_at?: string | null;
    isSelf: boolean;
  };
  isOnline: boolean;
}

function MemberAvatar({ member, isOnline }: MemberAvatarProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <div className="relative cursor-pointer">
          <Avatar className={cn(
            "h-6 w-6 border transition-all hover:scale-105",
            member.isSelf ? "border-primary" : "border-transparent",
            isOnline && "ring-1 ring-green-500 ring-offset-1 ring-offset-background"
          )}>
            <AvatarFallback className={cn(
              "text-[10px] text-white font-medium",
              getAvatarColor(member.full_name)
            )}>
              {member.full_name?.charAt(0) || '?'}
            </AvatarFallback>
          </Avatar>
          {isOnline && (
            <span className="absolute -bottom-0 -right-0 w-2 h-2 bg-green-500 rounded-full border border-background" />
          )}
        </div>
      </PopoverTrigger>
      <PopoverContent className="w-56 p-3" side="bottom" align="center">
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <Avatar className={cn(
              "h-10 w-10",
              isOnline && "ring-2 ring-green-500 ring-offset-2"
            )}>
              <AvatarFallback className={cn(
                "text-sm text-white font-medium",
                getAvatarColor(member.full_name)
              )}>
                {member.full_name?.charAt(0) || '?'}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col">
              <p className="font-medium text-sm">
                {member.full_name || 'משתמש'}
                {member.isSelf && <span className="text-muted-foreground mr-1">(את/ה)</span>}
              </p>
            </div>
          </div>
          <div className="text-sm border-t pt-2">
            {isOnline ? (
              <span className="flex items-center gap-2 text-green-600">
                <Circle className="h-2 w-2 fill-current" />
                מחובר/ת עכשיו
              </span>
            ) : (
              <span className="text-muted-foreground">
                נראה לאחרונה: {formatLastSeen(member.last_seen_at || null, false)}
              </span>
            )}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

const ChatMessageItem = React.forwardRef<HTMLDivElement, { 
  message: ChatMessage; 
  isOwn: boolean;
  showDate?: boolean;
  showSender?: boolean;
}>(({ message, isOwn, showDate, showSender }, ref) => {
  return (
    <div ref={ref}>
      {showDate && <DateSeparator date={message.created_at} />}
      <div className={cn(
        "flex gap-2 mb-3",
        isOwn ? "flex-row-reverse" : "flex-row"
      )}>
        {/* Avatar */}
        {!isOwn && showSender && (
          <Avatar className="h-7 w-7 shrink-0 shadow-sm">
            <AvatarFallback className={cn(
              "text-[11px] text-white font-semibold",
              getAvatarColor(message.sender_name || null)
            )}>
              {message.sender_name?.charAt(0) || '?'}
            </AvatarFallback>
          </Avatar>
        )}
        {!isOwn && !showSender && <div className="w-7" />}
        
        <div className={cn(
          "flex flex-col max-w-[80%]",
          isOwn ? "items-end" : "items-start"
        )}>
          {!isOwn && showSender && (
            <span className="text-[11px] font-semibold text-slate-400 mb-1 px-1">
              {message.sender_name}
            </span>
          )}
          <div className={cn(
            "rounded-2xl px-4 py-2.5 text-[13px] leading-relaxed",
            isOwn 
              ? "bg-gradient-to-br from-primary to-primary/80 text-primary-foreground rounded-tr-md shadow-lg shadow-primary/25" 
              : "bg-slate-700/80 text-slate-100 border border-slate-600/40 rounded-tl-md shadow-md"
          )}>
            {message.message}
          </div>
          <span className="text-[10px] text-slate-500 mt-1 px-1 font-medium">
            {new Date(message.created_at).toLocaleTimeString('he-IL', { 
              hour: '2-digit', 
              minute: '2-digit' 
            })}
          </span>
        </div>
      </div>
    </div>
  );
});
ChatMessageItem.displayName = 'ChatMessageItem';

export function GroupChat({ isOpen, onClose }: GroupChatProps) {
  const { user, profile } = useAuth();
  const { messages, isLoading, isSending, sendMessage, isEnabled } = useGroupChat();
  const { data: groupMembers = [] } = useGroupMembers();
  const { isUserOnline, onlineCount } = useOnlinePresence();
  const { isBanned, isCheckingBan } = useChatBans();
  const { typingUsers, handleTyping, stopTyping } = useTypingIndicator(
    profile?.class_id || null,
    profile?.group_number
  );
  const [inputValue, setInputValue] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [hasInitiallyScrolled, setHasInitiallyScrolled] = useState(false);

  // All group members including current user
  const allMembers = [
    { user_id: user?.id || '', full_name: profile?.full_name || null, last_seen_at: null as string | null, isSelf: true },
    ...groupMembers.map(m => ({ ...m, isSelf: false }))
  ];

  // Scroll to bottom immediately when chat opens or messages first load
  useLayoutEffect(() => {
    if (isOpen && scrollRef.current && messages.length > 0 && !hasInitiallyScrolled) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      setHasInitiallyScrolled(true);
    }
  }, [isOpen, messages.length, hasInitiallyScrolled]);

  // Reset scroll flag when chat closes
  useEffect(() => {
    if (!isOpen) {
      setHasInitiallyScrolled(false);
    }
  }, [isOpen]);

  // Auto scroll to bottom on new messages
  useEffect(() => {
    if (scrollRef.current && hasInitiallyScrolled) {
      // Only auto-scroll if user is near bottom (within 150px)
      const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
      const isNearBottom = scrollHeight - scrollTop - clientHeight < 150;
      
      if (isNearBottom) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
    }
  }, [messages, hasInitiallyScrolled]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen && inputRef.current && !isBanned) {
      inputRef.current.focus();
    }
  }, [isOpen, isBanned]);

  const remainingChars = MAX_MESSAGE_LENGTH - inputValue.length;
  const showCharCount = inputValue.length > 400;
  const isOverLimit = inputValue.length > MAX_MESSAGE_LENGTH;

  // Handle emoji selection
  const handleEmojiSelect = (emoji: string) => {
    if (inputValue.length + emoji.length <= MAX_MESSAGE_LENGTH) {
      setInputValue(prev => prev + emoji);
      inputRef.current?.focus();
      handleTyping();
    }
  };

  const handleSend = async () => {
    if (!inputValue.trim() || isSending || isBanned || isOverLimit) return;
    
    const text = inputValue;
    setInputValue('');
    stopTyping(); // Stop typing indicator when sending
    
    const success = await sendMessage(text);
    if (!success) {
      // Restore input if failed
      setInputValue(text);
    }
  };

  // Handle input change with typing indicator
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.slice(0, MAX_MESSAGE_LENGTH + 50);
    setInputValue(value);
    if (value.length > 0) {
      handleTyping();
    } else {
      stopTyping();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Check if we should show sender name (different from previous message)
  const shouldShowSender = (index: number): boolean => {
    if (index === 0) return true;
    const currentMsg = messages[index];
    const prevMsg = messages[index - 1];
    return currentMsg.sender_id !== prevMsg.sender_id;
  };

  // Check if we should show date separator
  const shouldShowDate = (index: number): boolean => {
    if (index === 0) return true;
    const currentDate = new Date(messages[index].created_at).toDateString();
    const prevDate = new Date(messages[index - 1].created_at).toDateString();
    return currentDate !== prevDate;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 w-80 sm:w-[380px] bg-slate-900 border border-slate-700/50 rounded-3xl shadow-2xl shadow-black/30 flex flex-col max-h-[75vh] overflow-hidden animate-in slide-in-from-bottom-4 duration-300">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-slate-700/50 bg-gradient-to-l from-primary/20 via-primary/10 to-slate-800">
        <div className="flex items-center gap-3">
          <div className="relative p-2.5 bg-primary/20 rounded-xl border border-primary/30">
            <MessageCircle className="h-5 w-5 text-primary" />
            {onlineCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-slate-900 animate-pulse" />
            )}
          </div>
          <div>
            <h3 className="font-bold text-[15px] text-white">צ'אט קבוצתי</h3>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400 font-medium">
              <span>קבוצה {profile?.group_number}</span>
              <span className="text-slate-600">•</span>
              <span className="flex items-center gap-1 text-green-400">
                <Circle className="h-1.5 w-1.5 fill-current" />
                {onlineCount} מחוברים
              </span>
            </div>
          </div>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8 rounded-xl hover:bg-slate-700/80 text-slate-400 hover:text-white">
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Members bar */}
      <div className="flex items-center gap-2 px-4 py-2 border-b border-slate-700/30 bg-slate-800/50">
        <div className="p-1.5 bg-slate-700/50 rounded-lg">
          <Users className="h-3.5 w-3.5 text-slate-400" />
        </div>
        <div className="flex-1 overflow-x-auto scrollbar-hide px-1 py-1.5">
          <div className="flex items-center gap-2">
            {allMembers.map((member) => (
              <MemberAvatar
                key={member.user_id}
                member={member}
                isOnline={isUserOnline(member.user_id)}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Messages */}
      <div 
        className="flex-1 overflow-y-auto p-4 bg-gradient-to-b from-slate-800/50 to-slate-800/80" 
        ref={scrollRef}
        style={{ minHeight: 0 }}
      >
        {!isEnabled ? (
          <div className="flex items-center justify-center h-32 text-slate-400 text-sm text-center">
            הצ'אט זמין רק לתלמידים בקבוצה
          </div>
        ) : isLoading || isCheckingBan ? (
          <div className="flex items-center justify-center h-32">
            <Loader2 className="h-6 w-6 animate-spin text-primary/50" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 text-slate-400 text-sm text-center gap-3">
            <div className="p-4 bg-slate-700/30 rounded-2xl border border-slate-600/30">
              <MessageCircle className="h-10 w-10 text-primary/40" />
            </div>
            <div className="space-y-1">
              <p className="font-medium text-slate-300">אין הודעות עדיין</p>
              <p className="text-xs text-slate-500">היו הראשונים לכתוב! <span className="unicode-bidi-isolate">💬</span></p>
            </div>
          </div>
        ) : (
          <div className="space-y-1">
            {messages.map((msg, index) => (
              <ChatMessageItem 
                key={msg.id} 
                message={msg} 
                isOwn={msg.sender_id === user?.id}
                showDate={shouldShowDate(index)}
                showSender={shouldShowSender(index)}
              />
            ))}
          </div>
        )}

        {/* Typing indicator */}
        {typingUsers.length > 0 && (
          <div className="flex items-center gap-2 px-3 py-2 mt-2 bg-slate-700/50 rounded-xl mx-1 animate-fade-in border border-slate-600/30">
            <div className="flex gap-1">
              <span className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
            <span className="text-[11px] text-slate-400 font-medium">
              {typingUsers.length === 1 
                ? `${typingUsers[0].user_name} מקליד/ה...`
                : `${typingUsers.length} אנשים מקלידים...`
              }
            </span>
          </div>
        )}
      </div>

      {/* Banned notice */}
      {isBanned && (
        <Alert variant="destructive" className="m-3 mb-0">
          <Ban className="h-4 w-4" />
          <AlertDescription>
            הגישה שלך לצ'אט הוגבלה. פנה למחנך הכיתה.
          </AlertDescription>
        </Alert>
      )}

      {/* Input */}
      {isEnabled && (
        <div className="p-3 border-t border-slate-700/50 bg-slate-800/80">
          <div className="flex gap-2 items-center">
            <EmojiPicker onEmojiSelect={handleEmojiSelect} disabled={isBanned} />
            <div className="flex-1 relative">
              <Input
                ref={inputRef}
                value={inputValue}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                onBlur={stopTyping}
                placeholder={isBanned ? "אין אפשרות לשלוח הודעות" : "כתבו הודעה..."}
                disabled={isSending || isBanned}
                className={cn(
                  "w-full rounded-xl bg-slate-700/50 border-slate-600/50 text-white placeholder:text-slate-500 focus:border-primary/50 focus:bg-slate-700 transition-colors",
                  isOverLimit && "border-destructive focus-visible:ring-destructive"
                )}
                dir="rtl"
                maxLength={MAX_MESSAGE_LENGTH + 50}
              />
              {showCharCount && (
                <span className={cn(
                  "absolute left-3 top-1/2 -translate-y-1/2 text-[10px] font-semibold",
                  isOverLimit ? "text-destructive" : remainingChars < 50 ? "text-amber-400" : "text-slate-500"
                )}>
                  {remainingChars}
                </span>
              )}
            </div>
            <Button 
              onClick={handleSend} 
              disabled={!inputValue.trim() || isSending || isBanned || isOverLimit}
              size="icon"
              className="rounded-xl shadow-md shadow-primary/30 hover:shadow-lg hover:shadow-primary/40 transition-shadow"
            >
              {isSending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </div>
          {!isBanned && (
            <p className="text-[9px] text-slate-500 mt-2 text-center font-medium">
              ההודעות נבדקות אוטומטית • מקסימום {MAX_MESSAGE_LENGTH} תווים
            </p>
          )}
        </div>
      )}
    </div>
  );
}
