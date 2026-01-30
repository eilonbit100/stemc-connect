import React, { useState } from 'react';
import { Smile } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';

const emojiCategories = [
  {
    name: 'פרצופים',
    emojis: ['😀', '😃', '😄', '😁', '😅', '😂', '🤣', '😊', '😇', '🙂', '😉', '😍', '🥰', '😘', '😋', '😜', '🤪', '😎', '🤩', '🥳', '😏', '😌', '😔', '😢', '😭', '😤', '😠', '🤔', '🤫', '🤭', '😱', '😴', '🤮', '🤧', '😷']
  },
  {
    name: 'מחוות',
    emojis: ['👍', '👎', '👏', '🙌', '🤝', '✌️', '🤞', '🤟', '🤘', '👌', '🤌', '👋', '✋', '🖐️', '💪', '🙏']
  },
  {
    name: 'לבבות',
    emojis: ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '💕', '💞', '💓', '💗', '💖', '💘', '💝']
  },
  {
    name: 'סמלים',
    emojis: ['⭐', '✨', '🌟', '💫', '🔥', '💯', '✅', '❌', '❓', '❗', '💡', '📌', '🎯', '🏆', '🎉', '🎊', '🎁', '📚', '✏️', '📝']
  },
  {
    name: 'אוכל',
    emojis: ['🍕', '🍔', '🍟', '🌭', '🍿', '🧁', '🍩', '🍪', '🍰', '🎂', '🍫', '🍬', '☕', '🧃', '🍎', '🍊']
  }
];

interface EmojiPickerProps {
  onEmojiSelect: (emoji: string) => void;
  disabled?: boolean;
}

export function EmojiPicker({ onEmojiSelect, disabled }: EmojiPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState(0);

  const handleEmojiClick = (emoji: string) => {
    onEmojiSelect(emoji);
    setIsOpen(false);
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled={disabled}
          className="h-9 w-9 rounded-xl hover:bg-muted/80 text-muted-foreground hover:text-foreground transition-colors"
        >
          <Smile className="h-5 w-5" />
        </Button>
      </PopoverTrigger>
      <PopoverContent 
        className="w-72 p-0 rounded-2xl shadow-xl" 
        side="top" 
        align="start"
        sideOffset={8}
      >
        {/* Category tabs */}
        <div className="flex border-b overflow-x-auto scrollbar-hide">
          {emojiCategories.map((category, index) => (
            <button
              key={category.name}
              onClick={() => setActiveCategory(index)}
              className={cn(
                "flex-1 min-w-fit px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap",
                activeCategory === index 
                  ? "text-primary border-b-2 border-primary bg-primary/5" 
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              )}
            >
              {category.name}
            </button>
          ))}
        </div>
        
        {/* Emoji grid */}
        <div className="p-2 max-h-48 overflow-y-auto">
          <div className="grid grid-cols-8 gap-0.5">
            {emojiCategories[activeCategory].emojis.map((emoji, index) => (
              <button
                key={`${emoji}-${index}`}
                onClick={() => handleEmojiClick(emoji)}
                className="w-8 h-8 flex items-center justify-center text-lg hover:bg-muted rounded-lg transition-colors hover:scale-110 active:scale-95"
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
