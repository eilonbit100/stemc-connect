import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';

export type MaxMood = 'default' | 'laughing' | 'excited' | 'cool' | 'wink' | 
               'thinking' | 'sad' | 'surprised' | 'gentle' | 'sleepy';

export interface MaxMessage {
  id: string;
  role: 'user' | 'max';
  content: string;
  timestamp: Date;
  shouldStop?: boolean;
  suggestGroupChat?: boolean;
}

export interface QuestionContext {
  questionId: string;
  questionText: string;
  topicName: string;
}

interface MaxContextValue {
  // State
  isOpen: boolean;
  isPanelOpen: boolean;
  isLoading: boolean;
  messages: MaxMessage[];
  currentQuestion: QuestionContext | null;
  bubbleMessage: string | null;
  hasStopped: boolean;
  currentMood: MaxMood;
  
  // Actions
  openChat: () => void;
  closeChat: () => void;
  togglePanel: () => void;
  setCurrentQuestion: (question: QuestionContext | null) => void;
  sendMessage: (message: string) => void;
  requestHint: (studentAnswer: string) => Promise<void>;
  clearMessages: () => void;
  showBubble: (message: string) => void;
  hideBubble: () => void;
  setIsLoading: (loading: boolean) => void;
  addMessage: (message: Omit<MaxMessage, 'id' | 'timestamp'>) => void;
  setHasStopped: (stopped: boolean) => void;
  setMood: (mood: MaxMood) => void;
}

export const MaxContext = createContext<MaxContextValue | undefined>(undefined);

interface MaxProviderProps {
  children: ReactNode;
}

export function MaxProvider({ children }: MaxProviderProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<MaxMessage[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState<QuestionContext | null>(null);
  const [bubbleMessage, setBubbleMessage] = useState<string | null>(null);
  const [hasStopped, setHasStopped] = useState(false);
  const [currentMood, setCurrentMood] = useState<MaxMood>('default');

  const setMood = useCallback((mood: MaxMood) => {
    setCurrentMood(mood);
  }, []);

  const openChat = useCallback(() => {
    setIsOpen(true);
    setIsPanelOpen(true);
  }, []);

  const closeChat = useCallback(() => {
    setIsPanelOpen(false);
  }, []);

  const togglePanel = useCallback(() => {
    setIsPanelOpen(prev => !prev);
  }, []);

  const addMessage = useCallback((message: Omit<MaxMessage, 'id' | 'timestamp'>) => {
    const newMessage: MaxMessage = {
      ...message,
      id: `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, newMessage]);
    
    // Check if Max suggests stopping
    if (message.shouldStop) {
      setHasStopped(true);
    }
  }, []);

  const sendMessage = useCallback((content: string) => {
    addMessage({ role: 'user', content });
  }, [addMessage]);

  const requestHint = useCallback(async (studentAnswer: string) => {
    if (!currentQuestion) return;
    setIsLoading(true);
  }, [currentQuestion]);

  const clearMessages = useCallback(() => {
    setMessages([]);
    setHasStopped(false);
  }, []);

  const showBubble = useCallback((message: string) => {
    setBubbleMessage(message);
    // Auto-hide after 8 seconds for better readability
    setTimeout(() => {
      setBubbleMessage(null);
    }, 8000);
  }, []);

  const hideBubble = useCallback(() => {
    setBubbleMessage(null);
  }, []);

  const value: MaxContextValue = {
    isOpen,
    isPanelOpen,
    isLoading,
    messages,
    currentQuestion,
    bubbleMessage,
    hasStopped,
    currentMood,
    openChat,
    closeChat,
    togglePanel,
    setCurrentQuestion,
    sendMessage,
    requestHint,
    clearMessages,
    showBubble,
    hideBubble,
    setIsLoading,
    addMessage,
    setHasStopped,
    setMood,
  };

  return (
    <MaxContext.Provider value={value}>
      {children}
    </MaxContext.Provider>
  );
}

export function useMax() {
  const context = useContext(MaxContext);
  if (!context) {
    throw new Error('useMax must be used within a MaxProvider');
  }
  return context;
}
