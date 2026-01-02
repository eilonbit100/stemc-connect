import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { GripVertical, Pencil, Trash2, Video, HelpCircle } from 'lucide-react';
import { Question } from '@/hooks/useTopicsManagement';

interface SortableQuestionItemProps {
  question: Question;
  index: number;
  onEdit: (question: Question) => void;
  onDelete: (question: Question) => void;
}

export function SortableQuestionItem({ 
  question, 
  index, 
  onEdit, 
  onDelete 
}: SortableQuestionItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: question.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-4 rounded-xl border bg-card p-4 transition-all duration-200 ${
        !question.is_active ? 'opacity-50' : ''
      } ${isDragging ? 'shadow-lg ring-2 ring-primary z-50 opacity-90' : ''}`}
    >
      <button
        {...attributes}
        {...listeners}
        className="cursor-grab active:cursor-grabbing p-1 rounded hover:bg-muted transition-colors touch-none"
        aria-label="Drag to reorder"
      >
        <GripVertical className="h-5 w-5 text-muted-foreground" />
      </button>
      
      <span className="text-lg font-bold text-muted-foreground w-8">{index + 1}.</span>
      <div className="w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0 bg-primary/10">
        {question.type === 'video' ? (
          <Video className="h-6 w-6 text-primary" />
        ) : (
          <HelpCircle className="h-6 w-6 text-primary" />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <Badge variant={question.type === 'video' ? 'secondary' : 'default'} className="text-xs">
            {question.type === 'video' ? 'סרטון' : 'משימה'}
          </Badge>
          {!question.is_active && (
            <Badge variant="secondary" className="text-xs">לא פעיל</Badge>
          )}
        </div>
        <h3 className="text-base font-medium truncate mt-1">
          {question.title || (question.type === 'video' ? 'סרטון YouTube' : question.text?.substring(0, 50) + (question.text && question.text.length > 50 ? '...' : ''))}
        </h3>
      </div>

      <div className="flex items-center gap-1">
        <Button variant="ghost" size="icon" onClick={() => onEdit(question)}>
          <Pencil className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onDelete(question)}
          className="text-destructive hover:text-destructive"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
