import { Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useMax } from '@/contexts/MaxContext';
import { useMaxChat } from '@/hooks/useMaxChat';
import { cn } from '@/lib/utils';

interface MaxHintButtonProps {
  questionId: string;
  questionText: string;
  topicName: string;
  studentAnswer?: string;
  disabled?: boolean;
  className?: string;
}

export function MaxHintButton({
  questionId,
  questionText,
  topicName,
  studentAnswer = '',
  disabled = false,
  className,
}: MaxHintButtonProps) {
  const { isLoading, setCurrentQuestion, openChat, hintLevel } = useMax();
  const { getHint } = useMaxChat({
    questionId,
    questionText,
    topicName,
  });

  const handleClick = async () => {
    // Set the current question context
    setCurrentQuestion({
      questionId,
      questionText,
      topicName,
    });
    
    // Open the chat panel
    openChat();
    
    // Request a hint
    await getHint(studentAnswer);
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleClick}
      disabled={disabled || isLoading}
      className={cn(
        "gap-2 bg-gradient-to-r from-blue-500/10 to-purple-500/10 hover:from-blue-500/20 hover:to-purple-500/20 border-blue-300/50 dark:border-blue-700/50",
        className
      )}
    >
      <Sparkles className="h-4 w-4 text-blue-500" />
      <span>
        {hintLevel === 1 ? 'קבל רמז ממקס' : `רמז ${hintLevel}/3`}
      </span>
    </Button>
  );
}
