import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useMax, MaxMood } from '@/contexts/MaxContext';
import { cn } from '@/lib/utils';
import { RTLText } from '@/components/shared/RTLText';

// Import mood images (9 moods)
import maxDefault from '@/assets/max-moods/default.png';
import maxExcited from '@/assets/max-moods/excited.png';
import maxCool from '@/assets/max-moods/cool.png';
import maxSleepy from '@/assets/max-moods/sleepy.png';
import maxThinking from '@/assets/max-moods/thinking.png';
import maxHappy from '@/assets/max-moods/happy.png';
import maxConfused from '@/assets/max-moods/confused.png';
import maxProud from '@/assets/max-moods/proud.png';
import maxSad from '@/assets/max-moods/sad.png';

// Map moods to their images
const moodImages: Record<MaxMood, string> = {
  default: maxDefault,   // ברירת מחדל - חיוך עדין וידידותי
  excited: maxExcited,   // מתרגש - מצביע עם טלפון ואגודל
  cool: maxCool,         // מגניב עם משקפיים ואגודל
  sleepy: maxSleepy,     // ישנוני - מפהק עם Zzz
  thinking: maxThinking, // חושב - מגרד ראש
  happy: maxHappy,       // שמח מאוד - צוחק עם שני אגודלים
  confused: maxConfused, // מבולבל/מופתע
  proud: maxProud,       // גאה - קורץ עם סימן שלום
  sad: maxSad,           // עצוב/מודאג
};

export function MaxAvatar() {
  const { 
    isPanelOpen, 
    togglePanel, 
    bubbleMessage, 
    hideBubble,
    isLoading,
    currentMood,
  } = useMax();

  // בדיקה אם זו הכניסה הראשונה לאפליקציה
  const [hasAnimatedIn, setHasAnimatedIn] = useState(() => {
    return sessionStorage.getItem('max-has-entered') === 'true';
  });

  // Get the current mood image
  const avatarImage = moodImages[currentMood] || maxDefault;

  // אנימציית כניסה - רק בפעם הראשונה
  useEffect(() => {
    if (!hasAnimatedIn) {
      const timer = setTimeout(() => {
        setHasAnimatedIn(true);
        sessionStorage.setItem('max-has-entered', 'true');
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [hasAnimatedIn]);

  return (
    <div className="fixed top-20 left-2 sm:left-4 z-50 flex items-start gap-2">
      {/* Chat Bubble - Enhanced with pulse animation */}
      <AnimatePresence>
        {bubbleMessage && !isPanelOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, x: -20 }}
            animate={{ 
              opacity: 1, 
              scale: [1, 1.02, 1], 
              x: 0 
            }}
            exit={{ opacity: 0, scale: 0.8, x: -20 }}
            transition={{ 
              type: 'spring', 
              damping: 20, 
              stiffness: 300,
              scale: { duration: 2, repeat: Infinity, ease: "easeInOut" }
            }}
            className="relative max-w-[220px] sm:max-w-[300px] bg-gradient-to-br from-primary/10 via-card to-card/95 
                       shadow-xl rounded-2xl rounded-tl-sm p-3 sm:p-4 border-2 border-primary/30
                       backdrop-blur-sm cursor-pointer hover:border-primary/50 transition-colors"
            onClick={hideBubble}
          >
            <RTLText className="text-xs sm:text-sm text-foreground leading-relaxed font-medium" as="p">
              {bubbleMessage}
            </RTLText>
            {/* Decorative gradient overlay */}
            <div className="absolute inset-0 rounded-2xl rounded-tl-sm bg-gradient-to-br from-primary/10 to-transparent pointer-events-none" />
            {/* Arrow pointing to avatar */}
            <div className="absolute -left-2 top-4 w-0 h-0 border-t-[8px] border-t-transparent border-b-[8px] border-b-transparent border-r-[10px] border-r-primary/30" />
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        initial={hasAnimatedIn 
          ? { opacity: 0 }
          : { scale: 0, rotate: -180, opacity: 0 }
        }
        animate={{ 
          scale: 1, 
          rotate: 0, 
          opacity: 1 
        }}
        transition={hasAnimatedIn
          ? { duration: 0.15 }
          : { type: 'spring', damping: 12, stiffness: 200, delay: 0.2 }
        }
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={togglePanel}
        className={cn(
          "relative flex-shrink-0",
          "w-14 h-14 sm:w-20 sm:h-20",
          "rounded-full overflow-hidden",
          "shadow-lg border-2",
          "bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 p-[2px]",
          "transition-all duration-300",
          isPanelOpen && "ring-2 ring-primary ring-offset-2 ring-offset-background"
        )}
        aria-label="פתח צ'אט עם מקס"
      >
        <div className="w-full h-full rounded-full overflow-hidden bg-background relative">
          <AnimatePresence mode="sync" initial={false}>
            <motion.img 
              key={currentMood}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ 
                duration: 0.3,
                ease: "easeInOut"
              }}
              src={avatarImage} 
              alt="מקס - מלווה הלמידה" 
              className="w-full h-full object-cover object-center absolute inset-0"
            />
          </AnimatePresence>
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
                className="w-6 h-6 sm:w-8 sm:h-8 border-2 border-primary border-t-transparent rounded-full"
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.button>
    </div>
  );
}
