import React from 'react';

/**
 * Clean editorial article body renderer supporting paragraphs, ## / ### headings,
 * > blockquotes, - bullet lists, and ![alt](url) inline images.
 */
export function ArticleBody({ content }: { content: string }) {
  const blocks = content
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  return (
    <div className="space-y-6 text-[16px] sm:text-[17px] leading-[1.82] text-[#4F3D2F]">
      {blocks.map((block, idx) => {
        if (block.startsWith('## ')) {
          return (
            <h2
              key={idx}
              className="pt-4 font-serif-editorial text-2xl sm:text-[27px] font-semibold text-[#4F3D2F] leading-snug"
            >
              {block.slice(3)}
            </h2>
          );
        }

        if (block.startsWith('### ')) {
          return (
            <h3
              key={idx}
              className="pt-2 font-serif-editorial text-xl font-semibold text-[#5C4636] leading-snug"
            >
              {block.slice(4)}
            </h3>
          );
        }

        if (block.startsWith('> ')) {
          const quoteText = block
            .split('\n')
            .map((line) => line.replace(/^>\s?/, ''))
            .join(' ');
          return (
            <blockquote
              key={idx}
              className="my-8 border-l-2 border-[#3B72CB] pl-5 py-1 font-serif-editorial italic text-xl sm:text-[22px] leading-relaxed text-[#5C4636]"
            >
              {quoteText}
            </blockquote>
          );
        }

        const lines = block.split('\n');
        if (lines.every((l) => l.trim().startsWith('- ') || l.trim().startsWith('* '))) {
          return (
            <ul key={idx} className="list-disc pl-6 space-y-2 text-[#5A4738]">
              {lines.map((line, lIdx) => (
                <li key={lIdx}>{renderInlineFormatting(line.trim().slice(2))}</li>
              ))}
            </ul>
          );
        }

        const imgMatch = block.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
        if (imgMatch) {
          return (
            <figure key={idx} className="my-8">
              <img
                src={imgMatch[2]}
                alt={imgMatch[1] || 'Travel story illustration'}
                loading="lazy"
                className="w-full rounded-[20px] object-cover max-h-[480px] shadow-sm"
              />
              {imgMatch[1] && (
                <figcaption className="mt-2.5 text-center text-xs text-[#8D7A6A]">
                  {imgMatch[1]}
                </figcaption>
              )}
            </figure>
          );
        }

        return (
          <p key={idx} className="text-[#4F3D2F]/95">
            {renderInlineFormatting(block)}
          </p>
        );
      })}
    </div>
  );
}

function renderInlineFormatting(text: string): React.ReactNode {
  // Basic bold **text** and italic *text* formatting safely without dangerouslySetInnerHTML
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={i} className="font-semibold text-[#3E2F23]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={i} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return part;
  });
}
