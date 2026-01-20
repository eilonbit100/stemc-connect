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
import { Button } from '@/components/ui/button';
import { 
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { 
  Bold, 
  Italic, 
  Underline as UnderlineIcon, 
  List, 
  ListOrdered, 
  Table as TableIcon,
  Undo,
  Redo,
  Plus,
  Minus,
  Trash2,
  Rows,
  Columns,
  ArrowDown,
} from 'lucide-react';
import { useEffect, useState } from 'react';

interface StudentRichTextEditorProps {
  content: string;
  onChange: (content: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

export function StudentRichTextEditor({ 
  content, 
  onChange, 
  placeholder = 'כתבו את התשובה שלכם כאן...',
  disabled = false,
}: StudentRichTextEditorProps) {
  const [tablePopoverOpen, setTablePopoverOpen] = useState(false);
  const [hoveredCell, setHoveredCell] = useState({ rows: 0, cols: 0 });

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: false,
      }),
      Underline,
      TextAlign.configure({
        types: ['paragraph'],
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
    ],
    content,
    editable: !disabled,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    editorProps: {
      attributes: {
        class: 'prose prose-sm max-w-none min-h-[120px] p-3 focus:outline-none',
        dir: 'rtl',
      },
    },
  });

  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content);
    }
  }, [content, editor]);

  useEffect(() => {
    if (editor) {
      editor.setEditable(!disabled);
    }
  }, [disabled, editor]);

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

  const maxRows = 6;
  const maxCols = 6;

  return (
    <div className={`border border-input rounded-md overflow-hidden bg-background ${disabled ? 'opacity-60' : ''}`}>
      {/* Toolbar */}
      {!disabled && (
        <div className="flex flex-wrap items-center gap-0.5 sm:gap-1 p-1.5 sm:p-2 border-b border-input bg-muted/30">
          {/* Text Formatting */}
          <div className="flex items-center">
            <Button
              type="button"
              variant={editor.isActive('bold') ? 'secondary' : 'ghost'}
              size="icon"
              className="h-7 w-7"
              onClick={() => editor.chain().focus().toggleBold().run()}
              title="מודגש"
            >
              <Bold className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              variant={editor.isActive('italic') ? 'secondary' : 'ghost'}
              size="icon"
              className="h-7 w-7"
              onClick={() => editor.chain().focus().toggleItalic().run()}
              title="נטוי"
            >
              <Italic className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              variant={editor.isActive('underline') ? 'secondary' : 'ghost'}
              size="icon"
              className="h-7 w-7"
              onClick={() => editor.chain().focus().toggleUnderline().run()}
              title="קו תחתון"
            >
              <UnderlineIcon className="h-3.5 w-3.5" />
            </Button>
          </div>

          <div className="hidden sm:block w-px h-5 bg-border mx-0.5 sm:mx-1" />

          {/* Lists */}
          <div className="flex items-center">
            <Button
              type="button"
              variant={editor.isActive('bulletList') ? 'secondary' : 'ghost'}
              size="icon"
              className="h-7 w-7"
              onClick={() => editor.chain().focus().toggleBulletList().run()}
              title="רשימה"
            >
              <List className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              variant={editor.isActive('orderedList') ? 'secondary' : 'ghost'}
              size="icon"
              className="h-7 w-7"
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
              title="רשימה ממוספרת"
            >
              <ListOrdered className="h-3.5 w-3.5" />
            </Button>
          </div>

          <div className="hidden sm:block w-px h-5 bg-border mx-0.5 sm:mx-1" />

          {/* Table */}
          <Popover open={tablePopoverOpen} onOpenChange={setTablePopoverOpen}>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                title="הוסף טבלה"
              >
                <TableIcon className="h-3.5 w-3.5" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-3" align="start">
              <div className="space-y-2">
                <p className="text-xs font-medium text-center">בחר גודל טבלה</p>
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
                        className={`w-4 h-4 border rounded-sm transition-colors ${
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

          {/* Undo/Redo */}
          <div className="flex items-center gap-0.5 mr-auto">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => editor.chain().focus().undo().run()}
              disabled={!editor.can().undo()}
              title="בטל"
            >
              <Undo className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => editor.chain().focus().redo().run()}
              disabled={!editor.can().redo()}
              title="בצע שוב"
            >
              <Redo className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}

      {/* Table Controls - Show when table is active */}
      {!disabled && editor.isActive('table') && (
        <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 px-1.5 sm:px-2 py-1 sm:py-1.5 border-b border-input bg-primary/5 text-xs">
          <span className="text-muted-foreground">טבלה:</span>
          
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-6 text-xs px-2 gap-1"
            onClick={() => editor.chain().focus().addRowAfter().run()}
          >
            <Rows className="h-3 w-3" />
            <Plus className="h-2.5 w-2.5" />
          </Button>
          
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-6 text-xs px-2 gap-1"
            onClick={() => editor.chain().focus().addColumnAfter().run()}
          >
            <Columns className="h-3 w-3" />
            <Plus className="h-2.5 w-2.5" />
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-6 text-xs px-2 gap-1 text-destructive hover:text-destructive"
            onClick={() => editor.chain().focus().deleteRow().run()}
          >
            <Rows className="h-3 w-3" />
            <Minus className="h-2.5 w-2.5" />
          </Button>
          
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-6 text-xs px-2 gap-1 text-destructive hover:text-destructive"
            onClick={() => editor.chain().focus().deleteColumn().run()}
          >
            <Columns className="h-3 w-3" />
            <Minus className="h-2.5 w-2.5" />
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-6 text-xs px-2 gap-1 text-destructive hover:text-destructive"
            onClick={() => editor.chain().focus().deleteTable().run()}
          >
            <Trash2 className="h-3 w-3" />
          </Button>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="h-6 text-xs px-2 gap-1"
            onClick={exitTable}
          >
            <ArrowDown className="h-3 w-3" />
            צא
          </Button>
        </div>
      )}

      {/* Editor */}
      <EditorContent 
        editor={editor} 
        className="[&_.ProseMirror]:min-h-[100px] [&_.ProseMirror]:p-3" 
      />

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
          margin: 0.5rem 0;
          overflow: hidden;
          table-layout: auto;
          width: 100%;
        }

        .ProseMirror table td,
        .ProseMirror table th {
          border: 1px solid hsl(var(--border));
          box-sizing: border-box;
          min-width: 1em;
          padding: 0.4rem 0.6rem;
          position: relative;
          text-align: right;
          vertical-align: top;
        }

        .ProseMirror table th {
          background-color: hsl(var(--muted));
          font-weight: 600;
        }

        .ProseMirror table .selectedCell:after {
          background: hsl(var(--primary) / 0.15);
          content: "";
          inset: 0;
          pointer-events: none;
          position: absolute;
          z-index: 2;
        }

        .ProseMirror table .column-resize-handle {
          background-color: hsl(var(--primary));
          bottom: -2px;
          pointer-events: none;
          position: absolute;
          left: -2px;
          top: 0;
          width: 4px;
        }

        .ProseMirror.resize-cursor {
          cursor: col-resize;
        }

        .ProseMirror ul,
        .ProseMirror ol {
          padding-right: 1.5rem;
          margin: 0.5rem 0;
        }

        .ProseMirror li {
          margin: 0.25rem 0;
        }
      `}</style>
    </div>
  );
}