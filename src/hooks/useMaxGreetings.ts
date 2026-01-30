import { useEffect, useRef, useCallback } from 'react';
import { useMax } from '@/contexts/MaxContext';
import { useAuth } from '@/hooks/useAuth';
import {
  getFirstTimeGreeting,
  getReturningGreeting,
  getQuestionContextGreeting,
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

  const showGreetingSequence = useCallback((greetings: MaxGreeting[], useMood: boolean = false) => {
    if (useMood) {
      setMood('wink');
      setTimeout(() => setMood('default'), 3000);
    }
    greetings.forEach(({ message, delay = 0 }) => {
      setTimeout(() => {
        showBubble(message);
      }, delay);
    });
  }, [showBubble, setMood]);

  useEffect(() => {
    if (hasShownWelcome.current || !profile) return;
    
    // Small delay to let the page load
    const timer = setTimeout(() => {
      const studentName = profile.full_name?.split(' ')[0] || 'חבר';
      
      if (isFirstVisit()) {
        // First time user - show wink mood
        showGreetingSequence(getFirstTimeGreeting(studentName), true);
        markFirstVisitComplete();
      } else {
        // Returning user
        showGreetingSequence(getReturningGreeting(studentName), true);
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
  const { showBubble } = useMax();
  const lastGroupRef = useRef<string | null>(null);

  const showGreetingSequence = useCallback((greetings: MaxGreeting[]) => {
    greetings.forEach(({ message, delay = 0 }) => {
      setTimeout(() => {
        showBubble(message);
      }, delay);
    });
  }, [showBubble]);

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
