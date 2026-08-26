import { useState, useEffect } from 'react';
import type { CSSProperties } from 'react';
import { X, Download, Pin, Copy, ChevronLeft, ExternalLink, Loader2 } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { documentsApi } from '@/services/api';
import type { Citation } from '@/types';
import HighlightText from '@/components/HighlightText';

interface OpenDocument {
  citation: Citation;
}

interface DocumentPanelProps {
  openDocuments: OpenDocument[];
  activeIdx: number;
  onTabClick: (idx: number) => void;
  onClose: (idx: number) => void;
}

export default function DocumentPanel({
  openDocuments,
  activeIdx,
  onTabClick,
  onClose,
}: DocumentPanelProps) {
  const [copied, setCopied] = useState(false);
  const queryClient = useQueryClient();
  const active = openDocuments[activeIdx];

  const { data: docsData } = useQuery({
    queryKey: ['documents'],
    queryFn: () => documentsApi.getAll(100, 0),
  });

  const { data: chunksData, isLoading: isLoadingChunks } = useQuery({
    queryKey: ['documentChunks', active?.citation.document_id],
    queryFn: () => (active?.citation.document_id ? documentsApi.getChunks(active.citation.document_id) : null),
    enabled: !!active?.citation.document_id,
  });

  // Auto-scroll to cited chunk or page when tab switches or chunks finish loading
  useEffect(() => {
    if (!chunksData?.chunks || !active?.citation) return;

    let targetElementId: string | null = null;
    if (active.citation.chunk_id) {
      targetElementId = `panel-chunk-${active.citation.chunk_id}`;
    } else if (active.citation.page_number) {
      const matching = chunksData.chunks.find((c) => c.page_number === active.citation.page_number);
      if (matching) {
        targetElementId = `panel-chunk-${matching.id}`;
      }
    }

    if (targetElementId) {
      const timer = setTimeout(() => {
        const el = document.getElementById(targetElementId!);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [chunksData, activeIdx, active?.citation]);

  const pinMutation = useMutation({
    mutationFn: ({ id, is_pinned }: { id: string; is_pinned: boolean }) =>
      documentsApi.togglePin(id, is_pinned),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['documents'] }),
  });

  if (!active) return null;

  const currentDoc = docsData?.documents.find((d) => d.id === active.citation.document_id);
  const isPinned = currentDoc?.is_pinned ?? false;

  const handleCopy = () => {
    navigator.clipboard.writeText(active.citation.chunk_text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleDownload = () => {
    if (!active.citation.document_id) return;
    const url = documentsApi.getDownloadUrl(active.citation.document_id);
    window.open(url, '_blank');
  };

  const handlePin = () => {
    if (!active.citation.document_id) return;
    pinMutation.mutate({ id: active.citation.document_id, is_pinned: !isPinned });
  };

  const allChunks = chunksData?.chunks ?? [];

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        background: 'var(--background)',
        borderLeft: '1px solid var(--border)',
      }}
    >
      {/* Document header */}
      <div
        style={{
          padding: '12px 16px',
          borderBottom: '1px solid var(--border)',
          flexShrink: 0,
          background: 'var(--surface-elevated)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            marginBottom: 10,
          }}
        >
          <span
            style={{
              flex: 1,
              fontSize: 13,
              fontWeight: 600,
              color: 'var(--foreground)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {active.citation.document_filename}
          </span>
          {/* Actions */}
          <button
            onClick={() => window.open(documentsApi.getDownloadUrl(active.citation.document_id), '_blank')}
            aria-label="Open original PDF file"
            title="Open original PDF in browser"
            style={{
              ...actionBtnStyle,
              color: 'var(--accent-1)',
            }}
          >
            <ExternalLink size={13} />
          </button>
          <button
            onClick={handleCopy}
            aria-label="Copy passage"
            title={copied ? 'Copied!' : 'Copy'}
            style={actionBtnStyle}
          >
            <Copy size={13} />
          </button>
          <button
            onClick={handleDownload}
            aria-label="Download document"
            title="Download PDF"
            style={actionBtnStyle}
          >
            <Download size={13} />
          </button>
          <button
            onClick={handlePin}
            aria-label={isPinned ? 'Unpin document' : 'Pin document'}
            title={isPinned ? 'Unpin' : 'Pin'}
            style={{
              ...actionBtnStyle,
              color: isPinned ? 'var(--accent-2)' : 'var(--foreground-muted)',
            }}
          >
            <Pin size={13} fill={isPinned ? 'var(--accent-2)' : 'none'} />
          </button>
          <button
            onClick={() => onClose(activeIdx)}
            aria-label="Close panel"
            style={actionBtnStyle}
          >
            <X size={13} />
          </button>
        </div>

        {/* Tabs for open documents */}
        {openDocuments.length > 0 && (
          <div
            style={{
              display: 'flex',
              gap: 6,
              overflowX: 'auto',
              paddingTop: 4,
              paddingBottom: 2,
            }}
          >
            {openDocuments.map((doc, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '4px 10px',
                  borderRadius: 6,
                  background: i === activeIdx ? 'var(--accent-4)' : 'var(--muted)',
                  border: `1px solid ${i === activeIdx ? 'var(--accent-3)' : 'var(--border)'}`,
                  flexShrink: 0,
                  cursor: 'pointer',
                }}
                onClick={() => onTabClick(i)}
                role="tab"
                aria-selected={i === activeIdx}
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && onTabClick(i)}
              >
                {doc.citation.citation_number && (
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      color: i === activeIdx ? 'var(--accent-1)' : 'var(--foreground-muted)',
                      background: i === activeIdx ? 'rgba(255,255,255,0.7)' : 'transparent',
                      padding: '1px 4px',
                      borderRadius: 3,
                    }}
                  >
                    [{doc.citation.citation_number}]
                  </span>
                )}
                <span style={{ fontSize: 11, color: i === activeIdx ? 'var(--accent-1)' : 'var(--foreground-muted)', fontWeight: i === activeIdx ? 600 : 400, maxWidth: 130, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {doc.citation.document_filename}
                  {doc.citation.page_number ? ` (p.${doc.citation.page_number})` : ''}
                </span>
                <button
                  onClick={(e) => { e.stopPropagation(); onClose(i); }}
                  aria-label={`Close tab`}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: 'var(--foreground-subtle)', display: 'flex', alignItems: 'center' }}
                >
                  <X size={11} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Document content - Full sequential chunks scroll */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '20px 16px',
        }}
      >
        {isLoadingChunks ? (
          <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--foreground-muted)' }}>
            <Loader2 size={20} style={{ animation: 'spin 1s linear infinite', margin: '0 auto 8px' }} />
            <p style={{ fontSize: 13, margin: 0 }}>Loading document pages...</p>
          </div>
        ) : allChunks.length === 0 ? (
          /* Fallback single snippet view if chunks not available */
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {active.citation.page_number && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 11, color: 'var(--foreground-muted)', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                  Page
                </span>
                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent-1)', background: 'var(--accent-4)', border: '1px solid var(--accent-3)', borderRadius: 6, padding: '2px 8px' }}>
                  {active.citation.page_number}
                </span>
              </div>
            )}
            <div style={{ padding: '16px 20px', borderRadius: 10, background: 'var(--accent-4)', border: '1.5px solid var(--accent-1)' }}>
              <p style={{ fontSize: 13, lineHeight: 1.65, color: 'var(--foreground)', margin: 0, whiteSpace: 'pre-wrap' }}>
                <HighlightText text={active.citation.chunk_text} query="" />
              </p>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {allChunks.map((chunk) => {
              const isCitationTarget =
                (active.citation.chunk_id && chunk.id === active.citation.chunk_id) ||
                (!active.citation.chunk_id && active.citation.page_number === chunk.page_number && chunk.content.includes(active.citation.chunk_text.slice(0, 30)));

              return (
                <div
                  key={chunk.id}
                  id={`panel-chunk-${chunk.id}`}
                  style={{
                    padding: '16px 18px',
                    borderRadius: 10,
                    background: isCitationTarget ? 'var(--accent-4)' : 'var(--surface-elevated)',
                    border: `1.5px solid ${isCitationTarget ? 'var(--accent-1)' : 'var(--border)'}`,
                    boxShadow: isCitationTarget ? '0 0 0 3px rgba(99, 102, 241, 0.15)' : 'none',
                    transition: 'all 0.2s',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 10 }}>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        color: isCitationTarget ? 'var(--accent-1)' : 'var(--foreground-muted)',
                        background: isCitationTarget ? 'rgba(255,255,255,0.8)' : 'var(--muted)',
                        border: `1px solid ${isCitationTarget ? 'var(--accent-3)' : 'var(--border)'}`,
                        borderRadius: 6,
                        padding: '2px 8px',
                      }}
                    >
                      Page {chunk.page_number}
                    </span>
                    {isCitationTarget && (
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          color: 'var(--accent-1)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        Target Citation {active.citation.citation_number ? `[${active.citation.citation_number}]` : ''}
                      </span>
                    )}
                  </div>
                  <p
                    style={{
                      fontSize: 13,
                      lineHeight: 1.65,
                      color: 'var(--foreground)',
                      margin: 0,
                      whiteSpace: 'pre-wrap',
                    }}
                  >
                    <HighlightText text={chunk.content} query="" />
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Mobile back button */}
      <div
        style={{
          display: 'none',
          padding: '12px 16px',
          borderTop: '1px solid var(--border)',
        }}
        className="mobile-back"
      >
        <button
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            fontSize: 14,
            color: 'var(--accent-2)',
            fontFamily: 'inherit',
            fontWeight: 500,
          }}
        >
          <ChevronLeft size={16} /> Back to chat
        </button>
      </div>
    </div>
  );
}

const actionBtnStyle: CSSProperties = {
  width: 28,
  height: 28,
  borderRadius: 6,
  border: 'none',
  background: 'none',
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: 'var(--foreground-muted)',
  transition: 'all 0.12s',
};
