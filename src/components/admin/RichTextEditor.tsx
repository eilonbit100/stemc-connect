import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import { Table } from '@tiptap/extension-table';
import { TableRow } from '@tiptap/extension-table-row';
import { TableCell } from '@tiptap/extension-table-cell';
import { TableHeader } from '@tiptap/extension-table-header';
import Placeholder from '@tiptap/extension-placeholder';
import Gapcursor from '@tiptap/extension-gapcursor';
import Mathematics from '@aarkue/tiptap-math-extension';
import 'katex/dist/katex.min.css';
import { CustomImage } from './ImageExtension';
import { Button } from '@/components/ui/button';
import { 
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { 
  Bold, 
  Italic, 
  Underline as UnderlineIcon, 
  List, 
  ListOrdered, 
  AlignLeft, 
  AlignCenter, 
  AlignRight, 
  Table as TableIcon,
  Undo,
  Redo,
  Plus,
  Minus,
  Trash2,
  Rows,
  Columns,
  ArrowDown,
  ImageIcon,
  Loader2,
  Sigma,
} from 'lucide-react';
import { useEffect, useState, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import katex from 'katex';

interface RichTextEditorProps {
  content: string;
  onChange: (content: string) => void;
  placeholder?: string;
}

export function RichTextEditor({ content, onChange, placeholder = 'הזן תוכן...' }: RichTextEditorProps) {
  const [tablePopoverOpen, setTablePopoverOpen] = useState(false);
  const [hoveredCell, setHoveredCell] = useState({ rows: 0, cols: 0 });
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [mathDialogOpen, setMathDialogOpen] = useState(false);
  const [mathInput, setMathInput] = useState('');
  const mathPreviewRef = useRef<HTMLDivElement>(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3],
        },
      }),
      Underline,
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      Gapcursor,
      Table.configure({
        resizable: true,
        handleWidth: 5,
        cellMinWidth: 50,
        lastColumnResizable: true,
      }),
      TableRow,
      TableHeader,
      TableCell,
      Placeholder.configure({
        placeholder,
      }),
      CustomImage,
      Mathematics,
    ],
    content,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    editorProps: {
      attributes: {
        class: 'prose prose-sm max-w-none min-h-[200px] p-4 focus:outline-none',
        dir: 'rtl',
      },
      handleDrop: (view, event, slice, moved) => {
        if (!moved && event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files.length > 0) {
          const files = Array.from(event.dataTransfer.files);
          const images = files.filter(file => file.type.startsWith('image/'));
          
          if (images.length > 0) {
            event.preventDefault();
            images.forEach(file => handleImageUpload(file));
            return true;
          }
        }
        return false;
      },
      handlePaste: (view, event) => {
        const items = event.clipboardData?.items;
        if (items) {
          for (const item of Array.from(items)) {
            if (item.type.startsWith('image/')) {
              event.preventDefault();
              const file = item.getAsFile();
              if (file) {
                handleImageUpload(file);
              }
              return true;
            }
          }
        }
        return false;
      },
    },
  });

  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content);
    }
  }, [content, editor]);

  // Render math preview
  useEffect(() => {
    if (mathPreviewRef.current && mathInput.trim()) {
      try {
        katex.render(mathInput, mathPreviewRef.current, {
          throwOnError: false,
          displayMode: true,
          output: 'html',
        });
        // Force LTR direction for proper math rendering
        mathPreviewRef.current.style.direction = 'ltr';
        mathPreviewRef.current.style.unicodeBidi = 'isolate';
      } catch (e) {
        if (mathPreviewRef.current) {
          mathPreviewRef.current.textContent = 'שגיאה בתחביר';
        }
      }
    } else if (mathPreviewRef.current) {
      mathPreviewRef.current.textContent = '';
    }
  }, [mathInput]);

  const insertMath = () => {
    if (!editor || !mathInput.trim()) return;
    
    editor
      .chain()
      .focus()
      .insertContent({
        type: 'inlineMath',
        attrs: { latex: mathInput, evaluate: 'no', display: 'no' },
      })
      .run();
    
    toast.success('המשוואה נוספה', { 
      description: 'ניתן לגרור את המשוואה למיקום הרצוי בתוך הטקסט' 
    });
    
    setMathInput('');
    setMathDialogOpen(false);
  };

  const insertSymbol = (symbol: string) => {
    setMathInput(prev => prev + symbol);
  };

  const handleImageUpload = async (file: File) => {
    if (!editor) return;
    
    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('הקובץ גדול מדי. גודל מקסימלי: 5MB');
      return;
    }

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('סוג קובץ לא נתמך. השתמש ב-JPEG, PNG, GIF או WebP');
      return;
    }

    setIsUploading(true);
    try {
      // Generate unique filename
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `questions/${fileName}`;

      // Upload to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from('question-images')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false,
        });

      if (uploadError) {
        throw uploadError;
      }

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('question-images')
        .getPublicUrl(filePath);

      // Insert image into editor
      editor.chain().focus().setImage({ src: publicUrl }).run();
      toast.success('התמונה הועלתה בהצלחה');
    } catch (error: any) {
      console.error('Error uploading image:', error);
      toast.error('שגיאה בהעלאת התמונה: ' + (error.message || 'נסה שוב'));
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      Array.from(files).forEach(file => handleImageUpload(file));
    }
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  if (!editor) {
    return null;
  }

  const insertTable = (rows: number, cols: number) => {
    editor
      .chain()
      .focus()
      .insertTable({ rows, cols, withHeaderRow: true })
      .command(({ tr, dispatch }) => {
        if (dispatch) {
          const { selection } = tr;
          const tableEnd = selection.$to.after(1);
          const paragraph = editor.schema.nodes.paragraph.create();
          tr.insert(tableEnd, paragraph);
        }
        return true;
      })
      .run();
    setTablePopoverOpen(false);
    setHoveredCell({ rows: 0, cols: 0 });
  };

  const exitTable = () => {
    const { state } = editor;
    const { selection } = state;
    const tablePos = selection.$from.after(1);
    editor.chain().focus().insertContentAt(tablePos, { type: 'paragraph' }).setTextSelection(tablePos + 1).run();
  };

  const addRowAfter = () => {
    editor.chain().focus().addRowAfter().run();
  };

  const addRowBefore = () => {
    editor.chain().focus().addRowBefore().run();
  };

  const addColumnAfter = () => {
    editor.chain().focus().addColumnAfter().run();
  };

  const addColumnBefore = () => {
    editor.chain().focus().addColumnBefore().run();
  };

  const deleteRow = () => {
    editor.chain().focus().deleteRow().run();
  };

  const deleteColumn = () => {
    editor.chain().focus().deleteColumn().run();
  };

  const deleteTable = () => {
    editor.chain().focus().deleteTable().run();
  };

  const maxRows = 8;
  const maxCols = 8;

  return (
    <div className="border border-input rounded-md overflow-hidden bg-background">
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/gif,image/webp"
        multiple
        className="hidden"
        onChange={handleFileSelect}
      />

      {/* Toolbar - scrollable on mobile */}
      <div className="flex items-center gap-0.5 sm:gap-1 p-1.5 sm:p-2 border-b border-input bg-muted/30 overflow-x-auto">
        <div className="flex items-center gap-0.5 sm:gap-1 flex-shrink-0">
          {/* Text Formatting */}
          <div className="flex items-center gap-0.5 border-l border-input pl-1 sm:pl-2 ml-1 sm:ml-2">
            <Button
              type="button"
              variant={editor.isActive('bold') ? 'secondary' : 'ghost'}
              size="icon"
              className="h-7 w-7 sm:h-8 sm:w-8"
              onClick={() => editor.chain().focus().toggleBold().run()}
              title="מודגש"
            >
              <Bold className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </Button>
            <Button
              type="button"
              variant={editor.isActive('italic') ? 'secondary' : 'ghost'}
              size="icon"
              className="h-7 w-7 sm:h-8 sm:w-8"
              onClick={() => editor.chain().focus().toggleItalic().run()}
              title="נטוי"
            >
              <Italic className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </Button>
            <Button
              type="button"
              variant={editor.isActive('underline') ? 'secondary' : 'ghost'}
              size="icon"
              className="h-7 w-7 sm:h-8 sm:w-8"
              onClick={() => editor.chain().focus().toggleUnderline().run()}
              title="קו תחתון"
            >
              <UnderlineIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </Button>
          </div>

          {/* Math Equation - Prominent position */}
          <div className="flex items-center gap-0.5 border-l border-input pl-1 sm:pl-2 ml-1 sm:ml-2">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7 sm:h-8 sm:w-8 bg-primary/10 hover:bg-primary/20"
              onClick={() => setMathDialogOpen(true)}
              title="הוסף משוואה מתמטית"
            >
              <Sigma className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary" />
            </Button>
          </div>

          {/* Lists */}
          <div className="flex items-center gap-0.5 border-l border-input pl-1 sm:pl-2 ml-1 sm:ml-2">
            <Button
              type="button"
              variant={editor.isActive('bulletList') ? 'secondary' : 'ghost'}
              size="icon"
              className="h-7 w-7 sm:h-8 sm:w-8"
              onClick={() => editor.chain().focus().toggleBulletList().run()}
              title="רשימה"
            >
              <List className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </Button>
            <Button
              type="button"
              variant={editor.isActive('orderedList') ? 'secondary' : 'ghost'}
              size="icon"
              className="h-7 w-7 sm:h-8 sm:w-8"
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
              title="רשימה ממוספרת"
            >
              <ListOrdered className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </Button>
          </div>

          {/* Alignment */}
          <div className="flex items-center gap-0.5 border-l border-input pl-1 sm:pl-2 ml-1 sm:ml-2">
            <Button
              type="button"
              variant={editor.isActive({ textAlign: 'right' }) ? 'secondary' : 'ghost'}
              size="icon"
              className="h-7 w-7 sm:h-8 sm:w-8"
              onClick={() => editor.chain().focus().setTextAlign('right').run()}
              title="יישור לימין"
            >
              <AlignRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </Button>
            <Button
              type="button"
              variant={editor.isActive({ textAlign: 'center' }) ? 'secondary' : 'ghost'}
              size="icon"
              className="h-7 w-7 sm:h-8 sm:w-8"
              onClick={() => editor.chain().focus().setTextAlign('center').run()}
              title="יישור למרכז"
            >
              <AlignCenter className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </Button>
            <Button
              type="button"
              variant={editor.isActive({ textAlign: 'left' }) ? 'secondary' : 'ghost'}
              size="icon"
              className="h-7 w-7 sm:h-8 sm:w-8"
              onClick={() => editor.chain().focus().setTextAlign('left').run()}
              title="יישור לשמאל"
            >
              <AlignLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </Button>
          </div>

          {/* Table */}
          <div className="flex items-center gap-0.5 border-l border-input pl-1 sm:pl-2 ml-1 sm:ml-2">
            <Popover open={tablePopoverOpen} onOpenChange={setTablePopoverOpen}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 sm:h-8 sm:w-8"
                  title="הוסף טבלה"
                >
                  <TableIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-3" align="start">
                <div className="space-y-3">
                  <p className="text-sm font-medium text-center">בחר גודל טבלה</p>
                  <div 
                    className="grid gap-1"
                    style={{ gridTemplateColumns: `repeat(${maxCols}, 1fr)` }}
                    onMouseLeave={() => setHoveredCell({ rows: 0, cols: 0 })}
                  >
                    {Array.from({ length: maxRows }).map((_, rowIndex) => (
                      Array.from({ length: maxCols }).map((_, colIndex) => (
                        <button
                          key={`${rowIndex}-${colIndex}`}
                          type="button"
                          className={`w-5 h-5 border rounded-sm transition-colors ${
                            rowIndex < hoveredCell.rows && colIndex < hoveredCell.cols
                              ? 'bg-primary border-primary'
                              : 'bg-muted/50 border-border hover:border-primary/50'
                          }`}
                          onMouseEnter={() => setHoveredCell({ rows: rowIndex + 1, cols: colIndex + 1 })}
                          onClick={() => insertTable(rowIndex + 1, colIndex + 1)}
                        />
                      ))
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground text-center">
                    {hoveredCell.rows > 0 && hoveredCell.cols > 0 
                      ? `${hoveredCell.rows} × ${hoveredCell.cols}`
                      : 'בחר גודל'}
                  </p>
                </div>
              </PopoverContent>
            </Popover>
          </div>

          {/* Image Upload */}
          <div className="flex items-center gap-0.5 border-l border-input pl-1 sm:pl-2 ml-1 sm:ml-2">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7 sm:h-8 sm:w-8"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              title="הוסף תמונה"
            >
              {isUploading ? (
                <Loader2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 animate-spin" />
              ) : (
                <ImageIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              )}
            </Button>
          </div>


          {/* Undo/Redo */}
          <div className="flex items-center gap-0.5 mr-auto">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7 sm:h-8 sm:w-8"
              onClick={() => editor.chain().focus().undo().run()}
              disabled={!editor.can().undo()}
              title="בטל"
            >
              <Undo className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7 sm:h-8 sm:w-8"
              onClick={() => editor.chain().focus().redo().run()}
              disabled={!editor.can().redo()}
              title="בצע שוב"
            >
              <Redo className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Table Controls - Show when table is active */}
      {editor.isActive('table') && (
        <div className="flex flex-wrap items-center gap-2 px-3 py-2 border-b border-input bg-primary/5">
          <span className="text-xs font-medium text-muted-foreground">עריכת טבלה:</span>
          
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 text-xs gap-1"
              onClick={addRowBefore}
              title="הוסף שורה למעלה"
            >
              <Rows className="h-3 w-3" />
              <Plus className="h-3 w-3" />
              למעלה
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 text-xs gap-1"
              onClick={addRowAfter}
              title="הוסף שורה למטה"
            >
              <Rows className="h-3 w-3" />
              <Plus className="h-3 w-3" />
              למטה
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 text-xs gap-1 text-destructive hover:text-destructive"
              onClick={deleteRow}
              title="מחק שורה"
            >
              <Rows className="h-3 w-3" />
              <Minus className="h-3 w-3" />
            </Button>
          </div>

          <div className="w-px h-5 bg-border" />

          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 text-xs gap-1"
              onClick={addColumnBefore}
              title="הוסף עמודה לפני"
            >
              <Columns className="h-3 w-3" />
              <Plus className="h-3 w-3" />
              לפני
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 text-xs gap-1"
              onClick={addColumnAfter}
              title="הוסף עמודה אחרי"
            >
              <Columns className="h-3 w-3" />
              <Plus className="h-3 w-3" />
              אחרי
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 text-xs gap-1 text-destructive hover:text-destructive"
              onClick={deleteColumn}
              title="מחק עמודה"
            >
              <Columns className="h-3 w-3" />
              <Minus className="h-3 w-3" />
            </Button>
          </div>

          <div className="w-px h-5 bg-border" />

          {/* Table Size Controls */}
          <div className="flex items-center gap-1">
            <span className="text-xs text-muted-foreground">רוחב:</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 text-xs px-2"
              onClick={() => {
                const table = document.querySelector('.ProseMirror table');
                if (table) (table as HTMLElement).style.width = '40%';
              }}
              title="טבלה קטנה"
            >
              40%
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 text-xs px-2"
              onClick={() => {
                const table = document.querySelector('.ProseMirror table');
                if (table) (table as HTMLElement).style.width = '60%';
              }}
              title="טבלה בינונית"
            >
              60%
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 text-xs px-2"
              onClick={() => {
                const table = document.querySelector('.ProseMirror table');
                if (table) (table as HTMLElement).style.width = '80%';
              }}
              title="טבלה גדולה"
            >
              80%
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 text-xs px-2"
              onClick={() => {
                const table = document.querySelector('.ProseMirror table');
                if (table) (table as HTMLElement).style.width = '100%';
              }}
              title="טבלה מלאה"
            >
              100%
            </Button>
          </div>

          <div className="w-px h-5 bg-border" />

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 text-xs gap-1 text-destructive hover:text-destructive border-destructive/30"
            onClick={deleteTable}
            title="מחק טבלה"
          >
            <Trash2 className="h-3 w-3" />
            מחק טבלה
          </Button>

          <div className="w-px h-5 bg-border" />

          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="h-7 text-xs gap-1"
            onClick={exitTable}
            title="צא מהטבלה"
          >
            <ArrowDown className="h-3 w-3" />
            צא מהטבלה
          </Button>
        </div>
      )}

      {/* Upload hint */}
      {isUploading && (
        <div className="flex items-center gap-2 px-3 py-2 border-b border-input bg-primary/5">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span className="text-sm text-muted-foreground">מעלה תמונה...</span>
        </div>
      )}

      {/* Editor */}
      <EditorContent editor={editor} className="[&_.ProseMirror]:min-h-[150px] [&_.ProseMirror]:p-4" />

      <style>{`
        .ProseMirror {
          direction: rtl;
          text-align: right;
        }
        .ProseMirror p.is-editor-empty:first-child::before {
          color: hsl(var(--muted-foreground));
          content: attr(data-placeholder);
          float: right;
          height: 0;
          pointer-events: none;
        }
        .ProseMirror table {
          border-collapse: collapse;
          margin: 1rem 0;
          overflow: hidden;
          width: 60%;
          table-layout: auto;
        }
        .ProseMirror table td,
        .ProseMirror table th {
          border: 1px solid hsl(var(--border));
          box-sizing: border-box;
          min-width: 40px;
          padding: 0.5rem;
          position: relative;
          vertical-align: top;
          font-size: 0.875rem;
        }
        .ProseMirror table th {
          background-color: hsl(var(--muted));
          font-weight: bold;
          text-align: right;
        }
        .ProseMirror table .selectedCell:after {
          background: hsl(var(--primary) / 0.15);
          content: "";
          left: 0;
          right: 0;
          top: 0;
          bottom: 0;
          pointer-events: none;
          position: absolute;
          z-index: 2;
        }
        .ProseMirror .tableWrapper {
          overflow-x: auto;
          margin: 1rem 0;
        }
        .ProseMirror .column-resize-handle {
          background-color: hsl(var(--primary));
          bottom: -2px;
          pointer-events: none;
          position: absolute;
          right: -2px;
          top: 0;
          width: 4px;
        }
        .ProseMirror.resize-cursor {
          cursor: col-resize;
        }
        .ProseMirror ul,
        .ProseMirror ol {
          padding-right: 1.5rem;
          padding-left: 0;
        }
        .ProseMirror ul {
          list-style-type: disc;
        }
        .ProseMirror ol {
          list-style-type: decimal;
        }
        .ProseMirror li {
          margin: 0.25rem 0;
        }
        .ProseMirror h1 {
          font-size: 1.5rem;
          font-weight: bold;
          margin: 1rem 0 0.5rem;
        }
        .ProseMirror h2 {
          font-size: 1.25rem;
          font-weight: bold;
          margin: 0.75rem 0 0.5rem;
        }
        .ProseMirror h3 {
          font-size: 1.1rem;
          font-weight: bold;
          margin: 0.5rem 0 0.25rem;
        }
        .ProseMirror p {
          margin: 0.5rem 0;
        }
        .ProseMirror:focus {
          outline: none;
        }
        /* Image styles */
        .ProseMirror img.question-image {
          max-width: 100%;
          height: auto;
          border-radius: 8px;
          margin: 1rem 0;
          cursor: pointer;
          transition: all 0.2s ease;
          display: block;
        }
        .ProseMirror img.question-image:hover {
          box-shadow: 0 4px 12px hsl(var(--primary) / 0.2);
        }
        .ProseMirror img.question-image.ProseMirror-selectednode {
          outline: 2px solid hsl(var(--primary));
          outline-offset: 2px;
        }
        /* Drag hint */
        .ProseMirror img.question-image::after {
          content: 'גרור לסידור מחדש';
          position: absolute;
          bottom: 8px;
          left: 50%;
          transform: translateX(-50%);
          background: hsl(var(--background) / 0.9);
          padding: 4px 8px;
          border-radius: 4px;
          font-size: 12px;
          opacity: 0;
          transition: opacity 0.2s ease;
        /* Math styles - CRITICAL: Force LTR for proper exponent/subscript display */
        .ProseMirror .Tiptap-mathematics-editor,
        .ProseMirror .Tiptap-mathematics-render,
        .ProseMirror .katex,
        .ProseMirror .katex-html {
          direction: ltr !important;
          unicode-bidi: isolate;
        }
        .ProseMirror .Tiptap-mathematics-editor,
        .ProseMirror .Tiptap-mathematics-render {
          background-color: hsl(var(--muted) / 0.5);
          border-radius: 4px;
          padding: 2px 6px;
          display: inline-block;
          cursor: pointer;
        }
        .ProseMirror .Tiptap-mathematics-editor:hover,
        .ProseMirror .Tiptap-mathematics-render:hover {
          background-color: hsl(var(--primary) / 0.1);
        }
        .ProseMirror .Tiptap-mathematics-editor.ProseMirror-selectednode,
        .ProseMirror .Tiptap-mathematics-render.ProseMirror-selectednode {
          outline: 2px solid hsl(var(--primary));
          outline-offset: 2px;
        }
      `}</style>

      {/* Math Dialog */}
      <Dialog open={mathDialogOpen} onOpenChange={setMathDialogOpen}>
        <DialogContent className="w-[95vw] max-w-lg p-4 sm:p-6" dir="rtl">
          <DialogHeader>
            <DialogTitle>הוסף משוואה מתמטית</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-3 sm:space-y-4">
            {/* Quick insert buttons */}
            <div className="space-y-2">
              <p className="text-xs sm:text-sm font-medium text-muted-foreground">קיצורים נפוצים:</p>
              <div className="flex flex-wrap gap-1.5 sm:gap-2">
                <Button type="button" variant="outline" size="sm" className="h-7 sm:h-9 text-xs sm:text-sm px-2 sm:px-3" onClick={() => insertSymbol('\\frac{}{}')} title="שבר">
                  ½
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-7 sm:h-9 text-xs sm:text-sm px-2 sm:px-3" onClick={() => insertSymbol('\\sqrt{}')} title="שורש">
                  √
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-7 sm:h-9 text-xs sm:text-sm px-2 sm:px-3" onClick={() => insertSymbol('^{}')} title="חזקה">
                  x²
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-7 sm:h-9 text-xs sm:text-sm px-2 sm:px-3" onClick={() => insertSymbol('_{}')} title="אינדקס תחתון">
                  xᵢ
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-7 sm:h-9 text-xs sm:text-sm px-2 sm:px-3" onClick={() => insertSymbol('\\pi')} title="פאי">
                  π
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-7 sm:h-9 text-xs sm:text-sm px-2 sm:px-3" onClick={() => insertSymbol('\\times')} title="כפל">
                  ×
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-7 sm:h-9 text-xs sm:text-sm px-2 sm:px-3" onClick={() => insertSymbol('\\div')} title="חילוק">
                  ÷
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-7 sm:h-9 text-xs sm:text-sm px-2 sm:px-3" onClick={() => insertSymbol('\\pm')} title="פלוס-מינוס">
                  ±
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-7 sm:h-9 text-xs sm:text-sm px-2 sm:px-3" onClick={() => insertSymbol('\\leq')} title="קטן או שווה">
                  ≤
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-7 sm:h-9 text-xs sm:text-sm px-2 sm:px-3" onClick={() => insertSymbol('\\geq')} title="גדול או שווה">
                  ≥
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-7 sm:h-9 text-xs sm:text-sm px-2 sm:px-3" onClick={() => insertSymbol('\\neq')} title="לא שווה">
                  ≠
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-7 sm:h-9 text-xs sm:text-sm px-2 sm:px-3" onClick={() => insertSymbol('\\sum_{i=1}^{n}')} title="סכום">
                  Σ
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-7 sm:h-9 text-xs sm:text-sm px-2 sm:px-3" onClick={() => insertSymbol('\\int_{a}^{b}')} title="אינטגרל">
                  ∫
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-7 sm:h-9 text-xs sm:text-sm px-2 sm:px-3" onClick={() => insertSymbol('\\infty')} title="אינסוף">
                  ∞
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-7 sm:h-9 text-xs sm:text-sm px-2 sm:px-3" onClick={() => insertSymbol('\\alpha')} title="אלפא">
                  α
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-7 sm:h-9 text-xs sm:text-sm px-2 sm:px-3" onClick={() => insertSymbol('\\beta')} title="בטא">
                  β
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-7 sm:h-9 text-xs sm:text-sm px-2 sm:px-3" onClick={() => insertSymbol('\\theta')} title="תטא">
                  θ
                </Button>
              </div>
            </div>

            {/* LaTeX input */}
            <div className="space-y-1.5 sm:space-y-2">
              <label className="text-xs sm:text-sm font-medium">קוד LaTeX:</label>
              <Textarea
                value={mathInput}
                onChange={(e) => setMathInput(e.target.value)}
                placeholder="למשל: \frac{a}{b} או x^2 + y^2 = z^2"
                dir="ltr"
                className="font-mono text-xs sm:text-sm"
                rows={2}
              />
            </div>

            {/* Preview */}
            <div className="space-y-1.5 sm:space-y-2">
              <label className="text-xs sm:text-sm font-medium">תצוגה מקדימה:</label>
              <div 
                ref={mathPreviewRef}
                className="p-3 sm:p-4 border rounded-lg bg-muted/50 min-h-[50px] sm:min-h-[60px] flex items-center justify-center text-base sm:text-lg"
                dir="ltr"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 flex-col-reverse sm:flex-row">
            <Button type="button" variant="outline" onClick={() => setMathDialogOpen(false)} className="w-full sm:w-auto">
              ביטול
            </Button>
            <Button type="button" onClick={insertMath} disabled={!mathInput.trim()} className="w-full sm:w-auto">
              הוסף משוואה
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
