import { useCallback, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useMax } from '@/contexts/MaxContext';
import { useAuth } from './useAuth';
import { toast } from 'sonner';

export interface MaxHintResponse {
  message: string;
  should_stop: boolean;
  suggest_group_chat: boolean;
  language: string;
}

interface UseMaxChatOptions {
  questionId: string;
  questionText: string;
  topicName: string;
}

export function useMaxChat(options?: UseMaxChatOptions) {
  const { 
    addMessage, 
    messages, 
    setIsLoading,
    showBubble,
    setCurrentQuestion,
    setHasStopped,
    setMood,
  } = useMax();
  
  const { profile } = useAuth();
  const studentName = profile?.full_name || 'תלמיד';
  
  const [error, setError] = useState<string | null>(null);

  const getHint = useCallback(async (studentAnswer: string) => {
    if (!options) return null;
    
    setError(null);
    setIsLoading(true);
    setMood('thinking'); // Set thinking mood while loading

    try {
      // Build conversation history from messages (only last 2 for efficiency)
      const conversationHistory = messages
        .filter(m => m.role === 'user' || m.role === 'max')
        .slice(-2)
        .map(m => ({
          role: m.role === 'max' ? 'assistant' : 'user',
          content: m.content,
        }));

      // Clean question text: remove HTML and limit to 300 chars
      const cleanQuestionText = options.questionText
        .replace(/<[^>]*>/g, '')
        .substring(0, 300);

      const { data, error: fnError } = await supabase.functions.invoke<MaxHintResponse>('max-hint', {
        body: {
          question_text: cleanQuestionText,
          topic_name: options.topicName,
          student_answer: studentAnswer,
          student_name: studentName,
          interaction_count: messages.filter(m => m.role === 'max').length,
          conversation_history: conversationHistory,
        },
      });

      if (fnError) {
        throw new Error(fnError.message);
      }

      if (!data) {
        throw new Error('No response from Max');
      }

      // Add Max's response as a message
      addMessage({
        role: 'max',
        content: data.message,
        shouldStop: data.should_stop,
        suggestGroupChat: data.suggest_group_chat,
      });

      // Update stopped state if Max suggests stopping
      if (data.should_stop) {
        setHasStopped(true);
        setMood('cool');
        setTimeout(() => setMood('default'), 3000);
      } else {
        setMood('excited');
        setTimeout(() => setMood('default'), 3000);
      }

      // Show bubble with a short version
      const bubbleText = data.message?.substring(0, 60) + '...';
      if (bubbleText) {
        showBubble(bubbleText);
      }

      return data;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'שגיאה בקבלת עזרה ממקס';
      setError(message);
      setMood('sad');
      setTimeout(() => setMood('default'), 3000);
      toast.error(message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [options, messages, addMessage, setIsLoading, showBubble, studentName, setHasStopped, setMood]);

  const chat = useCallback(async (userMessage: string, studentAnswer?: string) => {
    if (!options) return null;

    // Add user message
    addMessage({
      role: 'user',
      content: userMessage,
    });

    // Get response from Max
    return getHint(studentAnswer || userMessage);
  }, [options, addMessage, getHint]);

  const initializeForQuestion = useCallback((questionId: string, questionText: string, topicName: string) => {
    setCurrentQuestion({
      questionId,
      questionText,
      topicName,
    });
  }, [setCurrentQuestion]);

  return {
    getHint,
    chat,
    initializeForQuestion,
    error,
  };
}
