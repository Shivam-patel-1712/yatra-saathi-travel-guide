import React from 'react';

/**
 * Lightweight, safe inline markdown renderer (bold, inline code, bullets, blockquotes)
 * without dangerouslySetInnerHTML so user/bot text stays safe from XSS.
 */
function renderInline(line: string, keyPrefix: string): React.ReactNode[] {
  const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return parts.map((part, i) => {
    const key = `${keyPrefix}-${i}`;
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={key} className="font-bold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={key}
          className="rounded border border-emerald-400/25 bg-[#1B2A3B] px-1.5 py-0.5 text-[0.88em] font-semibold text-[#34D399]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return (
        <em key={key} className="italic text-[#CBD5E1]">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
}

export const MarkdownText: React.FC<{ content: string; className?: string }> = ({
  content,
  className = '',
}) => {
  const lines = content.split('\n');
  return (
    <div className={`space-y-1.5 text-[14.5px] leading-relaxed ${className}`}>
      {lines.map((raw, idx) => {
        const line = raw.trimEnd();
        if (!line.trim()) {
          return <div key={idx} className="h-1" />;
        }
        if (line.startsWith('> ')) {
          return (
            <div
              key={idx}
              className="rounded-lg border-l-3 border-amber-400 bg-[#2A180E] px-3 py-2 text-[13.5px] text-[#FDE68A]"
              style={{ borderLeftWidth: 3 }}
            >
              {renderInline(line.slice(2), `bq-${idx}`)}
            </div>
          );
        }
        if (line.startsWith('• ') || line.startsWith('- ')) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-saffron-500" />
              <span>{renderInline(line.slice(2), `li-${idx}`)}</span>
            </div>
          );
        }
        const numbered = line.match(/^(\d+)\.\s+(.*)$/);
        if (numbered) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-emerald-400/35 bg-[#0B2B25] text-[11px] font-bold text-[#34D399]">
                {numbered[1]}
              </span>
              <span>{renderInline(numbered[2], `ol-${idx}`)}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInline(line, `p-${idx}`)}</p>;
      })}
    </div>
  );
};
