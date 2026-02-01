import { useCallback, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useMax } from '@/contexts/MaxContext';
import { useAuth } from '@/hooks/useAuth';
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
    setMood('thinking'); // Use thinking mood while loading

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
          is_general_chat: false,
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

      // Update stopped state based on response
      if (data.should_stop) {
        setHasStopped(true);
        setMood('proud'); // Use proud mood when task is completed
        setTimeout(() => setMood('default'), 4000);
      } else if (data.suggest_group_chat) {
        // Max suggests group chat - show confused mood
        setMood('confused');
        setTimeout(() => setMood('default'), 5000);
      } else {
        setMood('happy'); // Use happy mood for successful responses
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
      setMood('sad'); // Use sad mood for errors
      setTimeout(() => setMood('default'), 3000);
      toast.error(message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [options, messages, addMessage, setIsLoading, showBubble, studentName, setHasStopped, setMood]);

  // General chat function - for when there's no specific question context
  const generalChat = useCallback(async (userMessage: string) => {
    setError(null);
    setIsLoading(true);
    setMood('thinking'); // Use thinking mood while loading

    try {
      // Build conversation history from messages (only last 3 for general chat)
      const conversationHistory = messages
        .filter(m => m.role === 'user' || m.role === 'max')
        .slice(-3)
        .map(m => ({
          role: m.role === 'max' ? 'assistant' : 'user',
          content: m.content,
        }));

      const { data, error: fnError } = await supabase.functions.invoke<MaxHintResponse>('max-hint', {
        body: {
          question_text: 'general',
          topic_name: '',
          student_answer: userMessage,
          student_name: studentName,
          interaction_count: messages.filter(m => m.role === 'max').length,
          conversation_history: conversationHistory,
          is_general_chat: true,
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
        shouldStop: false,
        suggestGroupChat: data.suggest_group_chat,
      });

      setMood('happy'); // Use happy for successful general chat responses
      setTimeout(() => setMood('default'), 3000);

      return data;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'שגיאה בשיחה עם מקס';
      setError(message);
      setMood('sad'); // Use sad mood for errors
      setTimeout(() => setMood('default'), 3000);
      toast.error(message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [messages, addMessage, setIsLoading, studentName, setMood]);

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

  // Chat function that works without specific question context
  const chatGeneral = useCallback(async (userMessage: string) => {
    // Add user message
    addMessage({
      role: 'user',
      content: userMessage,
    });

    // Get response from Max in general mode
    return generalChat(userMessage);
  }, [addMessage, generalChat]);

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
    chatGeneral,
    generalChat,
    initializeForQuestion,
    error,
  };
}
