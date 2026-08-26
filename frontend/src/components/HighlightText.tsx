import React from 'react';

interface HighlightTextProps {
  text: string;
  query: string;
  className?: string;
  style?: React.CSSProperties;
}

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'to', 'from', 'in', 'out', 'on', 'off', 'over', 'under', 'here', 'there',
  'when', 'where', 'why', 'how', 'all', 'any', 'both', 'each', 'few', 'more',
  'most', 'other', 'some', 'such', 'no', 'nor', 'not', 'only', 'own', 'same',
  'so', 'than', 'too', 'very', 's', 't', 'can', 'will', 'just', 'should',
  'now', 'of', 'and', 'or', 'for', 'with', 'it', 'at', 'by', 'as', 'if', 'this', 'that'
]);

/**
 * Highlights exact phrases or meaningful content keywords inside text, ignoring common stop-words.
 */
export default function HighlightText({ text, query, className, style }: HighlightTextProps) {
  if (!text) return null;
  if (!query || !query.trim()) {
    return <span className={className} style={style}>{text}</span>;
  }

  const cleanQuery = query.trim();
  const escapedQuery = cleanQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  // 1. Extract meaningful keywords (ignore stop words and 1-2 char noise)
  const keywords = cleanQuery
    .split(/\s+/)
    .map((w) => w.replace(/[^a-zA-Z0-9]/g, ''))
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w.toLowerCase()))
    .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));

  // Build pattern prioritizing full phrase, then keywords
  const searchTerms = [escapedQuery, ...keywords].filter((t) => t.length > 0);
  if (searchTerms.length === 0) {
    return <span className={className} style={style}>{text}</span>;
  }

  // Case-insensitive regex match
  const pattern = new RegExp(`(${searchTerms.join('|')})`, 'gi');
  const parts = text.split(pattern);

  return (
    <span className={className} style={style}>
      {parts.map((part, i) => {
        const isMatch = searchTerms.some((term) => term.toLowerCase() === part.toLowerCase());
        if (isMatch) {
          return (
            <mark
              key={i}
              style={{
                background: 'rgba(251, 191, 36, 0.38)', // Soft warm yellow
                color: 'var(--foreground)',
                fontWeight: 600,
                borderRadius: 4,
                padding: '1px 4px',
                margin: '0 1px',
              }}
            >
              {part}
            </mark>
          );
        }
        return part;
      })}
    </span>
  );
}
