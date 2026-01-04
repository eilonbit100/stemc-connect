import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { ResizableImage } from './ResizableImage';

export interface ImageOptions {
  inline: boolean;
  allowBase64: boolean;
  HTMLAttributes: Record<string, any>;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    customImage: {
      setImage: (options: {
        src: string;
        alt?: string;
        title?: string;
        width?: number | null;
        height?: number | null;
        alignment?: 'left' | 'center' | 'right';
      }) => ReturnType;
    };
  }
}

function parsePx(style: string, prop: 'width' | 'height'): number | null {
  const m = style.match(new RegExp(`${prop}\\s*:\\s*(\\d+(?:\\.\\d+)?)px`, 'i'));
  if (!m?.[1]) return null;
  const n = Number.parseFloat(m[1]);
  return Number.isFinite(n) ? n : null;
}

export const CustomImage = Node.create<ImageOptions>({
  name: 'image',

  addOptions() {
    return {
      inline: false,
      allowBase64: false,
      HTMLAttributes: {},
    };
  },

  inline() {
    return this.options.inline;
  },

  group() {
    return this.options.inline ? 'inline' : 'block';
  },

  draggable: true,

  addAttributes() {
    return {
      src: { default: null },
      alt: { default: null },
      title: { default: null },
      width: { default: null },
      height: { default: null },
      alignment: { default: 'center' },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'img[src]',
        getAttrs: (dom) => {
          const el = dom as HTMLElement;
          const style = el.getAttribute('style') ?? '';

          const dataAlignment = el.getAttribute('data-alignment');
          const dataWidth = el.getAttribute('data-width');
          const dataHeight = el.getAttribute('data-height');

          const width = dataWidth ? Number.parseFloat(dataWidth) : parsePx(style, 'width');
          const height = dataHeight ? Number.parseFloat(dataHeight) : parsePx(style, 'height');

          const alignment = (dataAlignment as any) ?? 'center';

          return {
            alignment: alignment === 'left' || alignment === 'right' || alignment === 'center' ? alignment : 'center',
            width: Number.isFinite(width as any) ? width : null,
            height: Number.isFinite(height as any) ? height : null,
          };
        },
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    const { alignment, width, height, ...rest } = HTMLAttributes;

    const alignStyle =
      alignment === 'left'
        ? 'margin-right: auto; margin-left: 0;'
        : alignment === 'right'
          ? 'margin-left: auto; margin-right: 0;'
          : 'margin-left: auto; margin-right: auto;';

    const sizeStyle = `${width ? `width: ${width}px;` : ''}${height ? `height: ${height}px;` : ''}`;

    return [
      'img',
      mergeAttributes(this.options.HTMLAttributes, rest, {
        class: 'question-image',
        style: `${alignStyle} display: block; max-width: 100%; ${sizeStyle}`.trim(),
        'data-alignment': alignment ?? 'center',
        ...(width ? { 'data-width': String(width) } : {}),
        ...(height ? { 'data-height': String(height) } : {}),
      }),
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(ResizableImage);
  },

  addCommands() {
    return {
      setImage:
        (options) =>
        ({ commands }) => {
          return commands.insertContent({
            type: this.name,
            attrs: options,
          });
        },
    };
  },
});
