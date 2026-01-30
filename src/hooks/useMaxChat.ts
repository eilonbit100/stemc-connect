import { useCallback, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useMax } from '@/contexts/MaxContext';
import { toast } from 'sonner';

export interface MaxHintResponse {
  praise: string;
  hint: string;
  question_to_student: string;
  language: string;
}

interface UseMaxChatOptions {
  questionId: string;
  questionText: string;
  topicName: string;
}

export function useMaxChat(options?: UseMaxChatOptions) {
  const { 
    hintLevel, 
    incrementHintLevel, 
    addMessage, 
    messages, 
    setIsLoading,
    showBubble,
    setCurrentQuestion,
  } = useMax();
  
  const [error, setError] = useState<string | null>(null);

  const getHint = useCallback(async (studentAnswer: string, customHintLevel?: number) => {
    if (!options) return null;
    
    setError(null);
    setIsLoading(true);

    try {
      // Build conversation history from messages (optimized: only last 2)
      const conversationHistory = messages
        .filter(m => m.role === 'user' || m.role === 'max')
        .slice(-2) // Last 2 messages only for token efficiency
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
          hint_level: customHintLevel ?? hintLevel,
          conversation_history: conversationHistory,
        },
      });

      if (fnError) {
        throw new Error(fnError.message);
      }

      if (!data) {
        throw new Error('No response from Max');
      }

      // Build the message content (simplified - no confusion field)
      let content = '';
      if (data.praise) content += data.praise + '\n\n';
      if (data.hint) content += data.hint + '\n\n';
      if (data.question_to_student) content += '💭 ' + data.question_to_student;

      // Add Max's response as a message
      addMessage({
        role: 'max',
        content: content.trim(),
        praise: data.praise,
        hint: data.hint,
        question: data.question_to_student,
      });

      // Show bubble with a short version
      const bubbleText = data.praise || data.hint?.substring(0, 50) + '...';
      if (bubbleText) {
        showBubble(bubbleText);
      }

      return data;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'שגיאה בקבלת רמז ממקס';
      setError(message);
      toast.error(message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [options, hintLevel, messages, addMessage, setIsLoading, showBubble]);

  const getNextHint = useCallback(async (studentAnswer: string) => {
    incrementHintLevel();
    return getHint(studentAnswer, Math.min(hintLevel + 1, 3));
  }, [getHint, hintLevel, incrementHintLevel]);

  const chat = useCallback(async (userMessage: string, studentAnswer?: string) => {
    if (!options) return null;

    // Add user message
    addMessage({
      role: 'user',
      content: userMessage,
    });

    // Get response from Max
    return getHint(studentAnswer || userMessage, hintLevel);
  }, [options, addMessage, getHint, hintLevel]);

  const initializeForQuestion = useCallback((questionId: string, questionText: string, topicName: string) => {
    setCurrentQuestion({
      questionId,
      questionText,
      topicName,
    });
  }, [setCurrentQuestion]);

  return {
    getHint,
    getNextHint,
    chat,
    initializeForQuestion,
    error,
    hintLevel,
  };
}
