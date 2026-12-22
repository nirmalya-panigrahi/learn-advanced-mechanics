import { useMemo } from 'react';
import katex from 'katex';

interface MathTextProps {
  tex: string;
  display?: boolean;
  className?: string;
}

/**
 * Renders LaTeX safely using KaTeX (no raw user HTML; throwOnError: false).
 */
export function MathText({ tex, display = false, className = '' }: MathTextProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(tex, {
        displayMode: display,
        throwOnError: false,
        strict: 'ignore',
        trust: false,
      });
    } catch {
      return null;
    }
  }, [tex, display]);

  if (html === null) {
    return (
      <span className={`font-mono text-sm text-[#43504C] ${className}`}>
        {tex}
      </span>
    );
  }

  return (
    <span
      className={display ? `block overflow-x-auto ${className}` : `inline ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
