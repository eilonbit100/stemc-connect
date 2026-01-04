import { NodeViewWrapper, NodeViewProps } from '@tiptap/react';
import { useState, useRef, useCallback } from 'react';
import { Trash2, GripVertical, Maximize2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function ResizableImage({ node, updateAttributes, deleteNode, selected, editor }: NodeViewProps) {
  const [isResizing, setIsResizing] = useState(false);
  const imageRef = useRef<HTMLImageElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const startPos = useRef({ x: 0, y: 0, width: 0, height: 0 });

  const { src, alt, width, height, alignment = 'center' } = node.attrs;

  const handleMouseDown = useCallback((e: React.MouseEvent, corner: string) => {
    e.preventDefault();
    e.stopPropagation();
    setIsResizing(true);
    
    const img = imageRef.current;
    if (!img) return;

    // Use the current width/height from attributes, or measure from the image
    const currentWidth = width || img.naturalWidth || img.offsetWidth;
    const currentHeight = height || img.naturalHeight || img.offsetHeight;

    startPos.current = {
      x: e.clientX,
      y: e.clientY,
      width: currentWidth,
      height: currentHeight,
    };

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = moveEvent.clientX - startPos.current.x;
      const deltaY = moveEvent.clientY - startPos.current.y;
      
      let newWidth = startPos.current.width;
      let newHeight = startPos.current.height;
      
      // Calculate new size based on corner
      if (corner.includes('e')) {
        newWidth = Math.max(50, startPos.current.width + deltaX);
      } else if (corner.includes('w')) {
        newWidth = Math.max(50, startPos.current.width - deltaX);
      }
      
      if (corner.includes('s')) {
        newHeight = Math.max(50, startPos.current.height + deltaY);
      } else if (corner.includes('n')) {
        newHeight = Math.max(50, startPos.current.height - deltaY);
      }

      // Maintain aspect ratio for corner resizing
      if (corner.length === 2) {
        const aspectRatio = startPos.current.width / startPos.current.height;
        if (Math.abs(deltaX) > Math.abs(deltaY)) {
          newHeight = newWidth / aspectRatio;
        } else {
          newWidth = newHeight * aspectRatio;
        }
      }

      updateAttributes({ 
        width: Math.round(newWidth),
        height: Math.round(newHeight),
      });
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  }, [updateAttributes]);

  const handleAlignmentChange = (newAlignment: 'left' | 'center' | 'right') => {
    updateAttributes({ alignment: newAlignment });
  };

  const resetSize = () => {
    updateAttributes({ width: null, height: null });
  };

  const getContainerStyle = (): React.CSSProperties => {
    const baseStyle: React.CSSProperties = {
      display: 'flex',
      width: '100%',
    };
    
    switch (alignment) {
      case 'left':
        return { ...baseStyle, justifyContent: 'flex-end' };
      case 'right':
        return { ...baseStyle, justifyContent: 'flex-start' };
      default:
        return { ...baseStyle, justifyContent: 'center' };
    }
  };

  return (
    <NodeViewWrapper className="relative my-4">
      <div style={getContainerStyle()}>
        <div 
          ref={containerRef}
          className={`relative inline-block group ${selected ? 'ring-2 ring-primary ring-offset-2 rounded-lg' : ''}`}
          style={{
            width: width ? `${width}px` : 'auto',
            maxWidth: '100%',
          }}
        >
          {/* Drag handle - always visible, positioned on the side */}
          <div 
            className="absolute -right-8 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity z-10"
            data-drag-handle
            style={{ cursor: 'grab' }}
          >
            <div className="bg-primary text-primary-foreground p-1.5 rounded-lg shadow-lg hover:bg-primary/90 cursor-grab active:cursor-grabbing">
              <GripVertical className="h-5 w-5" />
            </div>
          </div>

          <img
            ref={imageRef}
            src={src}
            alt={alt || ''}
            className="block rounded-lg select-none"
            style={{
              width: width ? `${width}px` : 'auto',
              height: height ? `${height}px` : 'auto',
              maxWidth: '100%',
            }}
            draggable={false}
          />

          {/* Controls overlay - visible on hover or when selected */}
          <div className={`absolute inset-0 rounded-lg transition-opacity pointer-events-none ${selected || isResizing ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
            {/* Top toolbar */}
            <div className="absolute top-2 left-1/2 -translate-x-1/2 flex items-center gap-1 bg-background/95 backdrop-blur-sm rounded-lg shadow-lg p-1 border pointer-events-auto">
              {/* Alignment buttons */}
              <Button
                type="button"
                variant={alignment === 'left' ? 'secondary' : 'ghost'}
                size="icon"
                className="h-7 w-7"
                onClick={() => handleAlignmentChange('left')}
                title="יישור לימין"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="4" width="12" height="16" rx="2"/>
                </svg>
              </Button>
              <Button
                type="button"
                variant={alignment === 'center' ? 'secondary' : 'ghost'}
                size="icon"
                className="h-7 w-7"
                onClick={() => handleAlignmentChange('center')}
                title="יישור למרכז"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="6" y="4" width="12" height="16" rx="2"/>
                </svg>
              </Button>
              <Button
                type="button"
                variant={alignment === 'right' ? 'secondary' : 'ghost'}
                size="icon"
                className="h-7 w-7"
                onClick={() => handleAlignmentChange('right')}
                title="יישור לשמאל"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="9" y="4" width="12" height="16" rx="2"/>
                </svg>
              </Button>

              <div className="w-px h-5 bg-border mx-1" />

              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={resetSize}
                title="אפס גודל"
              >
                <Maximize2 className="h-4 w-4" />
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-destructive hover:text-destructive"
                onClick={deleteNode}
                title="מחק תמונה"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>

            {/* Resize handles */}
            {/* Corners */}
            <div
              className="absolute top-0 left-0 w-4 h-4 bg-primary rounded-br-lg cursor-nw-resize hover:bg-primary/80 pointer-events-auto"
              onMouseDown={(e) => handleMouseDown(e, 'nw')}
            />
            <div
              className="absolute top-0 right-0 w-4 h-4 bg-primary rounded-bl-lg cursor-ne-resize hover:bg-primary/80 pointer-events-auto"
              onMouseDown={(e) => handleMouseDown(e, 'ne')}
            />
            <div
              className="absolute bottom-0 left-0 w-4 h-4 bg-primary rounded-tr-lg cursor-sw-resize hover:bg-primary/80 pointer-events-auto"
              onMouseDown={(e) => handleMouseDown(e, 'sw')}
            />
            <div
              className="absolute bottom-0 right-0 w-4 h-4 bg-primary rounded-tl-lg cursor-se-resize hover:bg-primary/80 pointer-events-auto"
              onMouseDown={(e) => handleMouseDown(e, 'se')}
            />

            {/* Edges */}
            <div
              className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-3 bg-primary/60 rounded-b cursor-n-resize hover:bg-primary pointer-events-auto"
              onMouseDown={(e) => handleMouseDown(e, 'n')}
            />
            <div
              className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-3 bg-primary/60 rounded-t cursor-s-resize hover:bg-primary pointer-events-auto"
              onMouseDown={(e) => handleMouseDown(e, 's')}
            />
            <div
              className="absolute left-0 top-1/2 -translate-y-1/2 w-3 h-8 bg-primary/60 rounded-r cursor-w-resize hover:bg-primary pointer-events-auto"
              onMouseDown={(e) => handleMouseDown(e, 'w')}
            />
            <div
              className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-8 bg-primary/60 rounded-l cursor-e-resize hover:bg-primary pointer-events-auto"
              onMouseDown={(e) => handleMouseDown(e, 'e')}
            />
          </div>

          {/* Size indicator */}
          {(isResizing || selected) && width && height && (
            <div className="absolute bottom-2 right-2 bg-background/95 backdrop-blur-sm text-xs px-2 py-1 rounded shadow border">
              {Math.round(width)} × {Math.round(height)}
            </div>
          )}
        </div>
      </div>
      
      {/* Drag hint text */}
      {selected && (
        <p className="text-xs text-muted-foreground text-center mt-2">
          גרור את הידית בצד ימין כדי להזיז את התמונה
        </p>
      )}
    </NodeViewWrapper>
  );
}
