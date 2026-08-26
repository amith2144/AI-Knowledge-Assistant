import CitationBadge from '@/components/CitationBadge';
import type { Message, Citation } from '@/types';
import { User, Sparkles } from 'lucide-react';

interface ChatMessageProps {
  message: Message;
  isStreaming?: boolean;
  onCitationClick?: (citation: Citation) => void;
}

/** Parse text like "...leave [1] entitlement..." into Markdown elements + citation badges. */
function renderFormattedContent(text: string, citations: Citation[], onCitationClick?: (c: Citation) => void) {
  // Split into paragraphs by double linebreaks
  const paragraphs = text.split(/\n\n+/);

  return paragraphs.map((paragraph, pIdx) => {
    const lines = paragraph.split('\n');

    return (
      <div key={pIdx} style={{ marginBottom: pIdx === paragraphs.length - 1 ? 0 : 12 }}>
        {lines.map((line, lIdx) => {
          const trimmed = line.trim();
          const isBullet = trimmed.startsWith('* ') || trimmed.startsWith('- ') || trimmed.startsWith('• ');
          const lineText = isBullet ? trimmed.replace(/^[\*\-\•]\s+/, '') : line;

          return (
            <div
              key={lIdx}
              style={{
                display: isBullet ? 'flex' : 'block',
                gap: isBullet ? 8 : 0,
                marginBottom: lIdx === lines.length - 1 ? 0 : 4,
                paddingLeft: isBullet ? 4 : 0,
              }}
            >
              {isBullet && (
                <span style={{ color: 'var(--accent-1)', fontWeight: 700, lineHeight: 1.65 }}>
                  •
                </span>
              )}
              <div style={{ flex: 1, lineHeight: 1.65 }}>
                {renderInlineMarkdown(lineText, citations, onCitationClick)}
              </div>
            </div>
          );
        })}
      </div>
    );
  });
}

function renderInlineMarkdown(text: string, citations: Citation[], onCitationClick?: (c: Citation) => void) {
  // 1. Split by citation badges [1], [2]
  const citationParts = text.split(/(\[\d+\])/g);

  return citationParts.map((part, cIdx) => {
    const citationMatch = part.match(/^\[(\d+)\]$/);
    if (citationMatch) {
      const num = parseInt(citationMatch[1]);
      const citation = citations.find((c) => c.citation_number === num);
      return (
        <CitationBadge
          key={cIdx}
          number={num}
          citation={citation}
          onClick={onCitationClick}
        />
      );
    }

    // 2. Parse bold text **bold**
    const boldParts = part.split(/(\*\*[^*]+\*\*)/g);
    return boldParts.map((bPart, bIdx) => {
      if (bPart.startsWith('**') && bPart.endsWith('**')) {
        const boldText = bPart.slice(2, -2);
        return (
          <strong key={bIdx} style={{ fontWeight: 600, color: 'var(--foreground)' }}>
            {boldText}
          </strong>
        );
      }
      return <span key={bIdx}>{bPart}</span>;
    });
  });
}

export default function ChatMessage({ message, isStreaming, onCitationClick }: ChatMessageProps) {
  const isUser = message.role === 'user';
  const citations = message.citations ?? [];

  if (isUser) {
    return (
      <div
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          padding: '4px 0',
        }}
      >
        <div
          style={{
            display: 'flex',
            gap: 10,
            maxWidth: '72%',
            alignItems: 'flex-end',
          }}
        >
          <div
            style={{
              padding: '12px 16px',
              borderRadius: '16px 16px 4px 16px',
              background: 'var(--accent-1)',
              color: 'white',
              fontSize: 14,
              lineHeight: 1.55,
            }}
          >
            {message.content}
          </div>
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: '50%',
              background: 'var(--accent-4)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <User size={14} color="var(--accent-1)" />
          </div>
        </div>
      </div>
    );
  }

  // Assistant message
  return (
    <div
      style={{
        display: 'flex',
        gap: 12,
        padding: '4px 0',
        maxWidth: '88%',
      }}
    >
      {/* AI avatar */}
      <div
        style={{
          width: 28,
          height: 28,
          borderRadius: '50%',
          background: 'var(--accent-1)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          marginTop: 2,
        }}
      >
        <Sparkles size={13} color="white" />
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        {/* Formatted Markdown content with inline citations */}
        <div
          className={isStreaming ? 'streaming-cursor' : ''}
          style={{
            fontSize: 14,
            lineHeight: 1.65,
            color: 'var(--foreground)',
          }}
        >
          {renderFormattedContent(message.content, citations, onCitationClick)}
        </div>

        {/* Citation list footer */}
        {citations.length > 0 && !isStreaming && (
          <div style={{ marginTop: 16 }}>
            <p
              style={{
                fontSize: 11,
                color: 'var(--foreground-subtle)',
                fontWeight: 600,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                margin: '0 0 8px',
              }}
            >
              Sources
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {citations.map((c) => (
                <button
                  key={c.id}
                  onClick={() => onCitationClick?.(c)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '8px 12px',
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                    background: 'var(--surface-elevated)',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.15s',
                    fontFamily: 'inherit',
                    width: '100%',
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--accent-3)'; e.currentTarget.style.background = 'var(--accent-4)'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = 'var(--surface-elevated)'; }}
                >
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: 'var(--accent-1)',
                      background: 'var(--accent-4)',
                      padding: '2px 6px',
                      borderRadius: 4,
                      flexShrink: 0,
                    }}
                  >
                    [{c.citation_number}]
                  </span>
                  <span
                    style={{
                      fontSize: 13,
                      fontWeight: 500,
                      color: 'var(--foreground)',
                      flex: 1,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {c.document_filename}
                  </span>
                  {c.page_number && (
                    <span
                      style={{
                        fontSize: 12,
                        color: 'var(--foreground-muted)',
                        flexShrink: 0,
                      }}
                    >
                      Page {c.page_number}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
