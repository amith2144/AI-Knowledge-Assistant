import type { Citation } from '@/types';

interface CitationBadgeProps {
  number: number;
  citation?: Citation;
  onClick?: (citation: Citation) => void;
}

export default function CitationBadge({ number, citation, onClick }: CitationBadgeProps) {
  return (
    <button
      className="citation-badge"
      title={citation ? `${citation.document_filename}${citation.page_number ? `, p.${citation.page_number}` : ''}` : `Source ${number}`}
      onClick={() => citation && onClick?.(citation)}
      aria-label={`Citation ${number}${citation ? `: ${citation.document_filename}` : ''}`}
    >
      {number}
    </button>
  );
}
