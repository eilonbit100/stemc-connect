import React from 'react';
import { getTextSegments } from '@/lib/rtlUtils';
import { cn } from '@/lib/utils';

interface RTLTextProps {
  children: string;
  className?: string;
  as?: 'span' | 'p' | 'h1' | 'h2' | 'h3' | 'h4' | 'div';
}

/**
 * Component that properly displays Hebrew text with emojis
 * Isolates emojis to prevent RTL/LTR mixing issues
 */
export function RTLText({ children, className, as: Component = 'span' }: RTLTextProps) {
  const segments = getTextSegments(children);
  
  return (
    <Component className={cn('unicode-bidi-plaintext', className)} dir="auto">
      {segments.map((segment, index) => 
        segment.type === 'emoji' ? (
          <bdi key={index} className="unicode-bidi-isolate">{segment.content}</bdi>
        ) : (
          <React.Fragment key={index}>{segment.content}</React.Fragment>
        )
      )}
    </Component>
  );
}
