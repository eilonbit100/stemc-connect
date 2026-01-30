import { useEffect, useRef, useCallback } from 'react';
import { useMax, MaxMood } from '@/contexts/MaxContext';
import { useAuth } from '@/hooks/useAuth';
import {
  getFirstTimeGreeting,
  getReturningGreeting,
  getQuestionContextGreeting,
  getGroupEncouragementMessage,
  isFirstVisit,
  markFirstVisitComplete,
  isFirstQuestionVisit,
  markQuestionVisited,
  MaxGreeting,
} from '@/lib/maxGreetings';

export function useMaxWelcome() {
  const { showBubble, setMood } = useMax();
  const { profile } = useAuth();
  const hasShownWelcome = useRef(false);

  const showGreetingSequence = useCallback((greetings: MaxGreeting[]) => {
    greetings.forEach(({ message, delay = 0, mood }) => {
      setTimeout(() => {
        // Set mood if specified, otherwise keep current
        if (mood) {
          setMood(mood as MaxMood);
        }
        showBubble(message);
      }, delay);
    });
    
    // Reset to default mood after last message + some buffer
    const lastDelay = greetings[greetings.length - 1]?.delay || 0;
    setTimeout(() => {
      setMood('default');
    }, lastDelay + 8000);
  }, [showBubble, setMood]);

  useEffect(() => {
    if (hasShownWelcome.current || !profile) return;
    
    // Small delay to let the page load
    const timer = setTimeout(() => {
      const studentName = profile.full_name?.split(' ')[0] || 'חבר';
      
      if (isFirstVisit()) {
        // First time user - comprehensive onboarding
        showGreetingSequence(getFirstTimeGreeting(studentName));
        markFirstVisitComplete();
      } else {
        // Returning user - shorter greeting
        showGreetingSequence(getReturningGreeting(studentName));
      }
      
      hasShownWelcome.current = true;
    }, 1000);
    
    return () => clearTimeout(timer);
  }, [profile, showGreetingSequence]);
}

export function useMaxQuestionGreeting(
  questionId: string | undefined, 
  topicName: string | undefined
) {
  const { showBubble } = useMax();
  const lastQuestionRef = useRef<string | null>(null);

  const showGreetingSequence = useCallback((greetings: MaxGreeting[]) => {
    greetings.forEach(({ message, delay = 0 }) => {
      setTimeout(() => {
        showBubble(message);
      }, delay);
    });
  }, [showBubble]);

  useEffect(() => {
    if (!questionId || !topicName) return;
    if (lastQuestionRef.current === questionId) return;
    
    // Check if this is a first visit to this question
    if (isFirstQuestionVisit(questionId)) {
      const timer = setTimeout(() => {
        showGreetingSequence(getQuestionContextGreeting(topicName));
        markQuestionVisited(questionId);
      }, 800);
      
      lastQuestionRef.current = questionId;
      return () => clearTimeout(timer);
    }
    
    lastQuestionRef.current = questionId;
  }, [questionId, topicName, showGreetingSequence]);
}

// Hook for task group page - greets when entering a new task group
export function useMaxTaskGroupGreeting(
  taskGroupId: string | undefined,
  topicName: string | undefined
) {
  const { showBubble, setMood } = useMax();
  const lastGroupRef = useRef<string | null>(null);

  const showGreetingSequence = useCallback((greetings: MaxGreeting[]) => {
    greetings.forEach(({ message, delay = 0, mood }) => {
      setTimeout(() => {
        if (mood) {
          setMood(mood as MaxMood);
        }
        showBubble(message);
      }, delay);
    });
  }, [showBubble, setMood]);

  useEffect(() => {
    if (!taskGroupId || !topicName) return;
    if (lastGroupRef.current === taskGroupId) return;
    
    // Check if this is a first visit to this task group
    const groupKey = `group_${taskGroupId}`;
    if (isFirstQuestionVisit(groupKey)) {
      const timer = setTimeout(() => {
        showGreetingSequence(getQuestionContextGreeting(topicName));
        markQuestionVisited(groupKey);
      }, 800);
      
      lastGroupRef.current = taskGroupId;
      return () => clearTimeout(timer);
    }
    
    lastGroupRef.current = taskGroupId;
  }, [taskGroupId, topicName, showGreetingSequence]);
}

// Hook for spontaneous group encouragement messages
export function useMaxGroupEncouragement() {
  const { showBubble, setMood } = useMax();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasShownRef = useRef(false);

  useEffect(() => {
    // Only show once per session
    if (hasShownRef.current) return;

    // Show group encouragement after 2 minutes of activity
    timerRef.current = setTimeout(() => {
      const encouragement = getGroupEncouragementMessage();
      if (encouragement.mood) {
        setMood(encouragement.mood as MaxMood);
      }
      showBubble(encouragement.message);
      hasShownRef.current = true;
      
      // Reset mood after message
      setTimeout(() => {
        setMood('default');
      }, 8000);
    }, 120000); // 2 minutes

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [showBubble, setMood]);
}
