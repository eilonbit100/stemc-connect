import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, Sparkles, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { useMax } from '@/contexts/MaxContext';
import { useMaxChat } from '@/hooks/useMaxChat';
import { cn } from '@/lib/utils';
import maxAvatarImage from '@/assets/max-avatar.png';

export function MaxChatPanel() {
  const { 
    isPanelOpen, 
    closeChat, 
    messages, 
    isLoading, 
    hintLevel,
    currentQuestion,
    clearMessages,
  } = useMax();
  
  const { chat, getHint, getNextHint } = useMaxChat(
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
    await chat(message);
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

  const handleGetNextHint = async () => {
    if (isLoading || hintLevel >= 3) return;
    await getNextHint('');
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
            className="fixed top-0 left-0 h-full w-full sm:w-96 bg-card border-r border-border shadow-xl z-50 flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-border bg-muted/30">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-primary/30">
                  <img src={maxAvatarImage} alt="מקס" className="w-full h-full object-cover" />
                </div>
                <div>
                  <h2 className="font-bold text-foreground">מקס</h2>
                  <p className="text-xs text-muted-foreground">מלווה הלמידה שלך</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={clearMessages}
                  title="התחל מחדש"
                  className="h-8 w-8"
                >
                  <RotateCcw className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={closeChat}
                  className="h-8 w-8"
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>
            </div>

            {/* Current Question Context */}
            {currentQuestion && (
              <div className="p-3 bg-primary/5 border-b border-border">
                <p className="text-xs text-muted-foreground mb-1">שאלה נוכחית:</p>
                <p className="text-sm line-clamp-2">{currentQuestion.questionText.replace(/<[^>]*>/g, '').substring(0, 100)}...</p>
                <Badge variant="secondary" className="mt-2 text-xs">
                  {currentQuestion.topicName}
                </Badge>
              </div>
            )}

            {/* Hint Level Indicator */}
            <div className="flex items-center justify-center gap-2 py-2 bg-muted/20 border-b border-border">
              <span className="text-xs text-muted-foreground">רמת רמז:</span>
              <div className="flex gap-1">
                {[1, 2, 3].map((level) => (
                  <div
                    key={level}
                    className={cn(
                      "w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-colors",
                      level <= hintLevel
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground"
                    )}
                  >
                    {level}
                  </div>
                ))}
              </div>
            </div>

            {/* Messages */}
            <ScrollArea className="flex-1 p-4" ref={scrollRef}>
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center py-8">
                  <div className="w-20 h-20 rounded-full overflow-hidden mb-4 border-2 border-primary/20">
                    <img src={maxAvatarImage} alt="מקס" className="w-full h-full object-cover" />
                  </div>
                  <h3 className="font-bold text-lg mb-2">היי! אני מקס 👋</h3>
                  <p className="text-muted-foreground text-sm max-w-[250px]">
                    אני כאן כדי לעזור לך לחשוב ולהתקדם. 
                    לחץ על "קבל רמז" או שאל אותי שאלה!
                  </p>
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
                          <img src={maxAvatarImage} alt="מקס" className="w-full h-full object-cover" />
                        </div>
                      )}
                      <div
                        className={cn(
                          "max-w-[80%] rounded-2xl px-4 py-2",
                          message.role === 'user'
                            ? "bg-primary text-primary-foreground rounded-tr-sm"
                            : "bg-muted rounded-tl-sm"
                        )}
                      >
                        <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                        <span className="text-[10px] opacity-60 mt-1 block">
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
                        <img src={maxAvatarImage} alt="מקס" className="w-full h-full object-cover" />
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

            {/* Hint Buttons */}
            {currentQuestion && (
              <div className="flex gap-2 p-3 border-t border-border bg-muted/20">
                <Button
                  onClick={handleGetHint}
                  disabled={isLoading}
                  variant="secondary"
                  className="flex-1 gap-2"
                >
                  <Sparkles className="h-4 w-4" />
                  קבל רמז
                </Button>
                {hintLevel < 3 && (
                  <Button
                    onClick={handleGetNextHint}
                    disabled={isLoading}
                    variant="outline"
                    className="flex-1 gap-2"
                  >
                    <Sparkles className="h-4 w-4" />
                    עוד רמז
                  </Button>
                )}
              </div>
            )}

            {/* Input */}
            <div className="p-4 border-t border-border">
              <div className="flex gap-2">
                <Input
                  ref={inputRef}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="שאל את מקס..."
                  disabled={isLoading}
                  className="flex-1"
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
