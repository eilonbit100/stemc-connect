import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useMax } from '@/contexts/MaxContext';
import maxAvatarImage from '@/assets/max-avatar.png';
import { cn } from '@/lib/utils';

export function MaxAvatar() {
  const { 
    isPanelOpen, 
    togglePanel, 
    bubbleMessage, 
    hideBubble,
    isLoading,
  } = useMax();

  const [hasAnimatedIn, setHasAnimatedIn] = useState(false);
  const [showWaveEmoji, setShowWaveEmoji] = useState(false);

  // Initial entrance animation
  useEffect(() => {
    const timer = setTimeout(() => {
      setHasAnimatedIn(true);
      // Show wave emoji briefly on first appearance
      setShowWaveEmoji(true);
      setTimeout(() => setShowWaveEmoji(false), 2000);
    }, 300);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="fixed top-20 left-4 z-50 flex items-start gap-2">
      {/* Chat Bubble */}
      <AnimatePresence>
        {bubbleMessage && !isPanelOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, x: -20 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            exit={{ opacity: 0, scale: 0.8, x: -20 }}
            className="relative max-w-[200px] bg-card shadow-lg rounded-2xl rounded-tl-sm p-3 border border-border"
            onClick={hideBubble}
          >
            <p className="text-sm text-foreground leading-relaxed">{bubbleMessage}</p>
            {/* Arrow pointing to avatar */}
            <div className="absolute -left-2 top-3 w-0 h-0 border-t-[6px] border-t-transparent border-b-[6px] border-b-transparent border-r-[8px] border-r-card" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Avatar Button with entrance animation */}
      <motion.button
        initial={{ scale: 0, rotate: -180, opacity: 0 }}
        animate={{ 
          scale: hasAnimatedIn ? 1 : 0, 
          rotate: hasAnimatedIn ? 0 : -180, 
          opacity: hasAnimatedIn ? 1 : 0 
        }}
        transition={{ 
          type: 'spring', 
          damping: 12, 
          stiffness: 200,
          delay: 0.2 
        }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={togglePanel}
        className={cn(
          "relative w-14 h-14 rounded-full overflow-hidden",
          "shadow-lg border-2",
          "bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 p-[2px]",
          "transition-all duration-300",
          isPanelOpen && "ring-2 ring-primary ring-offset-2 ring-offset-background"
        )}
        aria-label="פתח צ'אט עם מקס"
      >
        <div className="w-full h-full rounded-full overflow-hidden bg-background">
          <img 
            src={maxAvatarImage} 
            alt="מקס - מלווה הלמידה" 
            className="w-full h-full object-cover"
          />
        </div>
        
        {/* Breathing animation ring */}
        <motion.div
          className="absolute inset-0 rounded-full border-2 border-primary/30"
          animate={{
            scale: [1, 1.1, 1],
            opacity: [0.5, 0.2, 0.5],
          }}
          transition={{
            duration: 3,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />

        {/* Wave emoji on first entrance */}
        <AnimatePresence>
          {showWaveEmoji && !bubbleMessage && (
            <motion.div
              initial={{ opacity: 0, scale: 0, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0, y: -10 }}
              className="absolute -top-2 -right-2 text-2xl"
            >
              👋
            </motion.div>
          )}
        </AnimatePresence>

        {/* Loading indicator */}
        <AnimatePresence>
          {isLoading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex items-center justify-center bg-background/50 rounded-full"
            >
              <motion.div
                className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full"
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Status indicator */}
        <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-green-500 rounded-full border-2 border-background" />
      </motion.button>
    </div>
  );
}
