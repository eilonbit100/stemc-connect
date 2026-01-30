import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';

export interface MaxMessage {
  id: string;
  role: 'user' | 'max';
  content: string;
  timestamp: Date;
  praise?: string;
  hint?: string;
  question?: string;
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
  hintLevel: number;
  messages: MaxMessage[];
  currentQuestion: QuestionContext | null;
  bubbleMessage: string | null;
  
  // Actions
  openChat: () => void;
  closeChat: () => void;
  togglePanel: () => void;
  setCurrentQuestion: (question: QuestionContext | null) => void;
  sendMessage: (message: string) => void;
  requestHint: (studentAnswer: string) => Promise<void>;
  incrementHintLevel: () => void;
  resetHintLevel: () => void;
  clearMessages: () => void;
  showBubble: (message: string) => void;
  hideBubble: () => void;
  setIsLoading: (loading: boolean) => void;
  addMessage: (message: Omit<MaxMessage, 'id' | 'timestamp'>) => void;
}

const MaxContext = createContext<MaxContextValue | undefined>(undefined);

interface MaxProviderProps {
  children: ReactNode;
}

export function MaxProvider({ children }: MaxProviderProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [hintLevel, setHintLevel] = useState(1);
  const [messages, setMessages] = useState<MaxMessage[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState<QuestionContext | null>(null);
  const [bubbleMessage, setBubbleMessage] = useState<string | null>(null);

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
  }, []);

  const sendMessage = useCallback((content: string) => {
    addMessage({ role: 'user', content });
  }, [addMessage]);

  const requestHint = useCallback(async (studentAnswer: string) => {
    if (!currentQuestion) return;
    setIsLoading(true);
  }, [currentQuestion]);

  const incrementHintLevel = useCallback(() => {
    setHintLevel(prev => Math.min(prev + 1, 3));
  }, []);

  const resetHintLevel = useCallback(() => {
    setHintLevel(1);
  }, []);

  const clearMessages = useCallback(() => {
    setMessages([]);
    setHintLevel(1);
  }, []);

  const showBubble = useCallback((message: string) => {
    setBubbleMessage(message);
    // Auto-hide after 5 seconds
    setTimeout(() => {
      setBubbleMessage(null);
    }, 5000);
  }, []);

  const hideBubble = useCallback(() => {
    setBubbleMessage(null);
  }, []);

  const value: MaxContextValue = {
    isOpen,
    isPanelOpen,
    isLoading,
    hintLevel,
    messages,
    currentQuestion,
    bubbleMessage,
    openChat,
    closeChat,
    togglePanel,
    setCurrentQuestion,
    sendMessage,
    requestHint,
    incrementHintLevel,
    resetHintLevel,
    clearMessages,
    showBubble,
    hideBubble,
    setIsLoading,
    addMessage,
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
