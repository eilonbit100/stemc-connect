import { useEffect, useRef } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import DOMPurify from 'dompurify';

interface MathContentProps {
  html: string;
  className?: string;
}

export function MathContent({ html, className }: MathContentProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    
    // Find all math nodes and render them with KaTeX
    const mathElements = containerRef.current.querySelectorAll('[data-type="inlineMath"]');
    mathElements.forEach((el) => {
      const latex = el.getAttribute('data-latex');
      if (latex) {
        try {
          katex.render(latex, el as HTMLElement, { 
            throwOnError: false,
            displayMode: false,
            output: 'html',
          });
        } catch (error) {
          console.error('KaTeX render error:', error);
        }
      }
    });
  }, [html]);

  return (
    <div 
      ref={containerRef}
      className={className}
      dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(html, { ADD_ATTR: ['data-type', 'data-latex'] }) }}
    />
  );
}
