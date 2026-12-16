import React, { useMemo } from 'react';
import katex from 'katex';

/**
 * Matn ichidagi $...$ va $$...$$ LaTeX formulalarini KaTeX orqali xavfsiz render qiladi.
 */
export function MathText({ text, className = '' }) {
  const parts = useMemo(() => {
    const raw = String(text ?? '');
    const regex = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g;
    const nodes = [];
    let lastIndex = 0;

    for (const match of raw.matchAll(regex)) {
      const idx = match.index ?? 0;
      if (idx > lastIndex) {
        nodes.push({ type: 'text', content: raw.slice(lastIndex, idx), key: `t-${lastIndex}` });
      }
      const token = match[0];
      const isDisplay = token.startsWith('$$');
      const expr = isDisplay ? token.slice(2, -2) : token.slice(1, -1);
      const html = katex.renderToString(expr, {
        displayMode: isDisplay,
        throwOnError: false,
      });
      nodes.push({ type: 'math', html, isDisplay, key: `m-${idx}` });
      lastIndex = idx + token.length;
    }

    if (lastIndex < raw.length) {
      nodes.push({ type: 'text', content: raw.slice(lastIndex), key: `t-${lastIndex}` });
    }
    return nodes;
  }, [text]);

  return (
    <span className={className}>
      {parts.map((part) =>
        part.type === 'text' ? (
          <React.Fragment key={part.key}>{part.content}</React.Fragment>
        ) : (
          <span
            key={part.key}
            className={part.isDisplay ? 'block my-1.5 overflow-x-auto' : 'inline-block align-baseline'}
            dangerouslySetInnerHTML={{ __html: part.html }}
          />
        )
      )}
    </span>
  );
}

export function PureTex({ tex, displayMode = true, className = '' }) {
  const html = useMemo(
    () =>
      katex.renderToString(String(tex ?? ''), {
        displayMode,
        throwOnError: false,
      }),
    [tex, displayMode]
  );

  return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}
