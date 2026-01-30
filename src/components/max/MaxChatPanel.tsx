import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, Sparkles, RotateCcw, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { useMax, MaxMood } from '@/contexts/MaxContext';
import { useMaxChat } from '@/hooks/useMaxChat';
import { useChatState } from '@/contexts/ChatContext';
import { cn } from '@/lib/utils';
import { RTLText } from '@/components/shared/RTLText';

// Import all mood images for dynamic avatar
import maxGentle from '@/assets/max-moods/gentle.png';
import maxExcited from '@/assets/max-moods/excited-new.png';
import maxThinking from '@/assets/max-moods/thinking-new.png';
import maxWink from '@/assets/max-moods/wink.png';
import maxCool from '@/assets/max-moods/cool.png';
import maxSad from '@/assets/max-moods/sad.png';
import maxSurprised from '@/assets/max-moods/surprised.png';
import maxSleepy from '@/assets/max-moods/sleepy.png';
import maxLaughing from '@/assets/max-moods/laughing.png';

// Map moods to their images
const moodImages: Record<MaxMood, string> = {
  default: maxGentle,
  gentle: maxGentle,
  laughing: maxLaughing,
  excited: maxExcited,
  cool: maxCool,
  wink: maxWink,
  thinking: maxThinking,
  sad: maxSad,
  surprised: maxSurprised,
  sleepy: maxSleepy,
};

export function MaxChatPanel() {
  const { 
    isPanelOpen, 
    closeChat, 
    messages, 
    isLoading, 
    currentQuestion,
    clearMessages,
    hasStopped,
    currentMood,
  } = useMax();
  
  // Get current mood image
  const avatarImage = moodImages[currentMood] || maxGentle;
  
  const { setIsChatOpen } = useChatState();
  
  const { chat, getHint, chatGeneral } = useMaxChat(
    currentQuestion ? {
      questionId: currentQuestion.questionId,
      questionText: currentQuestion.questionText,
      topicName: currentQuestion.topicName,
    } : undefined
  );

  const [inputValue, setInputValue] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Scroll to bottom when messages change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Focus input when panel opens
  useEffect(() => {
    if (isPanelOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [isPanelOpen]);

  const handleSend = async () => {
    if (!inputValue.trim() || isLoading) return;
    const message = inputValue.trim();
    setInputValue('');
    
    if (currentQuestion) {
      // יש שאלה ספציפית - עזרה ממוקדת
      await chat(message);
    } else {
      // שיחה כללית - מקס יבקש הכוונה או יסביר מה הוא יכול לעשות
      await chatGeneral(message);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleGetHint = async () => {
    if (isLoading) return;
    await getHint('');
  };

  const handleOpenGroupChat = () => {
    closeChat();
    setIsChatOpen(true);
  };

  return (
    <AnimatePresence>
      {isPanelOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-background/60 backdrop-blur-sm z-40"
            onClick={closeChat}
          />

          {/* Panel */}
          <motion.div
            initial={{ x: '-100%', opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '-100%', opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed top-0 left-0 h-full w-full sm:w-96 bg-slate-900 border-r border-slate-700 shadow-xl z-50 flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-slate-700 bg-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-primary/30">
                  <img src={avatarImage} alt="מקס" className="w-full h-full object-contain object-bottom" />
                </div>
                <div>
                  <h2 className="font-bold text-white">מקס</h2>
                  <p className="text-xs text-slate-400">מלווה הלמידה הקבוצתי</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={clearMessages}
                  title="התחל מחדש"
                  className="h-8 w-8 text-slate-400 hover:text-white hover:bg-slate-700"
                >
                  <RotateCcw className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={closeChat}
                  className="h-8 w-8 text-slate-400 hover:text-white hover:bg-slate-700"
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>
            </div>

            {/* Current Question Context */}
            {currentQuestion && (
              <div className="p-3 bg-slate-800/50 border-b border-slate-700">
                <p className="text-xs text-slate-400 mb-1">שאלה נוכחית:</p>
                <p className="text-sm text-slate-200 line-clamp-2">{currentQuestion.questionText.replace(/<[^>]*>/g, '').substring(0, 100)}...</p>
                <Badge variant="secondary" className="mt-2 text-xs">
                  {currentQuestion.topicName}
                </Badge>
              </div>
            )}

            {/* Messages */}
            <ScrollArea className="flex-1 p-4" ref={scrollRef}>
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center py-8">
                  <div className="w-20 h-20 rounded-full overflow-hidden mb-4 border-2 border-primary/20">
                    <img src={avatarImage} alt="מקס" className="w-full h-full object-contain object-bottom" />
                  </div>
                  <h3 className="font-bold text-lg mb-2 text-white" dir="rtl">
                    <span className="unicode-bidi-plaintext">היי! אני מקס</span>{' '}
                    <span dir="ltr" className="unicode-bidi-isolate">👋</span>
                  </h3>
                  {currentQuestion ? (
                    <p className="text-slate-400 text-sm max-w-[250px]">
                      אני כאן כדי לעזור לכם לחשוב ולהתקדם יחד כקבוצה.
                      לחצו על "בקש עזרה" או שאלו אותי שאלה!
                    </p>
                  ) : (
                    <p className="text-slate-400 text-sm max-w-[250px]" dir="rtl">
                      <span className="unicode-bidi-plaintext">אני כאן לעזור עם שאלות הלימוד!</span>{' '}
                      <span dir="ltr" className="unicode-bidi-isolate">📚</span>
                      <br />
                      לכו לאחת המשימות ובקשו ממני עזרה,
                      <br />
                      או ספרו לי במה אתם צריכים עזרה!
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {messages.map((message) => (
                    <motion.div
                      key={message.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={cn(
                        "flex gap-2",
                        message.role === 'user' ? "flex-row-reverse" : "flex-row"
                      )}
                    >
                      {message.role === 'max' && (
                        <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 border border-primary/20">
                          <img src={avatarImage} alt="מקס" className="w-full h-full object-contain object-bottom" />
                        </div>
                      )}
                      <div
                        className={cn(
                          "max-w-[80%] rounded-2xl px-4 py-2",
                          message.role === 'user'
                            ? "bg-primary text-primary-foreground rounded-tr-sm"
                            : "bg-slate-800 text-slate-100 rounded-tl-sm"
                        )}
                      >
                        <RTLText className="text-sm whitespace-pre-wrap" as="p">
                          {message.content}
                        </RTLText>
                        <span className="text-[10px] opacity-60 mt-1 block text-slate-400">
                          {message.timestamp.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </motion.div>
                  ))}
                  
                  {/* Loading indicator */}
                  {isLoading && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="flex gap-2"
                    >
                      <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 border border-primary/20">
                        <img src={avatarImage} alt="מקס" className="w-full h-full object-contain object-bottom" />
                      </div>
                      <div className="bg-muted rounded-2xl rounded-tl-sm px-4 py-3">
                        <div className="flex gap-1">
                          <motion.div
                            className="w-2 h-2 bg-primary/60 rounded-full"
                            animate={{ y: [0, -5, 0] }}
                            transition={{ duration: 0.6, repeat: Infinity, delay: 0 }}
                          />
                          <motion.div
                            className="w-2 h-2 bg-primary/60 rounded-full"
                            animate={{ y: [0, -5, 0] }}
                            transition={{ duration: 0.6, repeat: Infinity, delay: 0.2 }}
                          />
                          <motion.div
                            className="w-2 h-2 bg-primary/60 rounded-full"
                            animate={{ y: [0, -5, 0] }}
                            transition={{ duration: 0.6, repeat: Infinity, delay: 0.4 }}
                          />
                        </div>
                      </div>
                    </motion.div>
                  )}
                </div>
              )}
            </ScrollArea>

            {/* Action Buttons - show only when no messages yet, or when stopped */}
            {currentQuestion && messages.length === 0 && !hasStopped && (
              <div className="flex gap-2 p-3 border-t border-slate-700 bg-slate-800/30">
                <Button
                  onClick={handleGetHint}
                  disabled={isLoading}
                  variant="secondary"
                  className="flex-1 gap-2"
                >
                  <Sparkles className="h-4 w-4" />
                  בקש עזרה
                </Button>
              </div>
            )}
            
            {/* Group chat button - show when stopped */}
            {currentQuestion && hasStopped && (
              <div className="flex gap-2 p-3 border-t border-slate-700 bg-slate-800/30">
                <Button
                  onClick={handleOpenGroupChat}
                  variant="default"
                  className="flex-1 gap-2"
                >
                  <Users className="h-4 w-4" />
                  עבור לצ'אט הקבוצתי
                </Button>
              </div>
            )}

            {/* Input */}
            <div className="p-4 border-t border-slate-700">
              <div className="flex gap-2">
                <Input
                  ref={inputRef}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="שאל את מקס..."
                  disabled={isLoading}
                  className="flex-1 bg-slate-800 border-slate-700 text-white placeholder:text-slate-500"
                />
                <Button
                  onClick={handleSend}
                  disabled={!inputValue.trim() || isLoading}
                  size="icon"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
