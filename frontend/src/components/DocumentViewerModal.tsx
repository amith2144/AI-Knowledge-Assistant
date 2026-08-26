import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { X, Download, Pin, FileText, Search, Loader2, ExternalLink, RefreshCw } from 'lucide-react';
import { documentsApi } from '@/services/api';
import HighlightText from '@/components/HighlightText';

interface DocumentViewerModalProps {
  documentId: string;
  initialQuery?: string;
  targetChunkId?: string;
  targetPageNumber?: number;
  onClose: () => void;
}

export default function DocumentViewerModal({
  documentId,
  initialQuery = '',
  targetChunkId,
  targetPageNumber,
  onClose,
}: DocumentViewerModalProps) {
  const [filterQuery, setFilterQuery] = useState('');
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['documentChunks', documentId],
    queryFn: () => documentsApi.getChunks(documentId),
    enabled: !!documentId,
  });

  const retryMutation = useMutation({
    mutationFn: () => documentsApi.retry(documentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      queryClient.invalidateQueries({ queryKey: ['documentChunks', documentId] });
    },
  });

  // Auto-scroll to target chunk or target page when loaded
  useEffect(() => {
    if (!data?.chunks || data.chunks.length === 0) return;

    let targetElementId: string | null = null;
    if (targetChunkId) {
      targetElementId = `chunk-${targetChunkId}`;
    } else if (targetPageNumber) {
      const matchingChunk = data.chunks.find((c) => c.page_number === targetPageNumber);
      if (matchingChunk) {
        targetElementId = `chunk-${matchingChunk.id}`;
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
  }, [data, targetChunkId, targetPageNumber]);

  const pinMutation = useMutation({
    mutationFn: ({ id, is_pinned }: { id: string; is_pinned: boolean }) =>
      documentsApi.togglePin(id, is_pinned),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      queryClient.invalidateQueries({ queryKey: ['documentChunks', documentId] });
    },
  });

  const handleDownload = () => {
    const url = documentsApi.getDownloadUrl(documentId);
    window.open(url, '_blank');
  };

  const isPinned = data?.is_pinned ?? false;

  const filteredChunks = (data?.chunks ?? []).filter((c) => {
    if (!filterQuery.trim()) return true;
    return c.content.toLowerCase().includes(filterQuery.toLowerCase());
  });

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(15, 23, 42, 0.55)',
        backdropFilter: 'blur(8px)',
        padding: 20,
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 840,
          maxHeight: '90vh',
          background: 'var(--background)',
          borderRadius: 16,
          border: '1px solid var(--border)',
          boxShadow: '0 24px 48px rgba(0,0,0,0.18)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 24px',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
            background: 'var(--surface-elevated)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: 'var(--accent-4)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <FileText size={18} color="var(--accent-1)" />
            </div>
            <div style={{ minWidth: 0 }}>
              <h2
                style={{
                  fontSize: 16,
                  fontWeight: 600,
                  margin: 0,
                  color: 'var(--foreground)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {data?.filename || 'Document Viewer'}
              </h2>
              {data && (
                <p style={{ fontSize: 12, color: 'var(--foreground-muted)', margin: '2px 0 0' }}>
                  Uploaded {new Date(data.upload_date).toLocaleDateString()} · {data.chunks.length} page passage{data.chunks.length !== 1 ? 's' : ''}
                </p>
              )}
            </div>
          </div>

          {/* Action buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            <button
              onClick={() => retryMutation.mutate()}
              disabled={retryMutation.isPending}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '7px 12px',
                borderRadius: 8,
                border: '1px solid var(--accent-3)',
                background: 'var(--accent-4)',
                fontSize: 12,
                fontWeight: 600,
                color: 'var(--accent-1)',
                cursor: retryMutation.isPending ? 'not-allowed' : 'pointer',
                fontFamily: 'inherit',
              }}
              title="Check and index any remaining pages from where it left off"
            >
              <RefreshCw size={13} style={{ animation: retryMutation.isPending ? 'spin 1s linear infinite' : 'none' }} />
              {retryMutation.isPending ? 'Indexing...' : 'Finish All Pages'}
            </button>

            <button
              onClick={handleDownload}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '7px 12px',
                borderRadius: 8,
                border: '1px solid var(--border)',
                background: 'var(--background)',
                fontSize: 12,
                fontWeight: 500,
                color: 'var(--foreground)',
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
              title="Open / Download original PDF file"
            >
              <ExternalLink size={13} color="var(--accent-1)" /> View PDF
            </button>

            <button
              onClick={() => pinMutation.mutate({ id: documentId, is_pinned: !isPinned })}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '7px 12px',
                borderRadius: 8,
                border: '1px solid var(--border)',
                background: isPinned ? 'var(--accent-4)' : 'var(--background)',
                fontSize: 12,
                fontWeight: 500,
                color: isPinned ? 'var(--accent-1)' : 'var(--foreground-muted)',
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              <Pin size={13} fill={isPinned ? 'var(--accent-1)' : 'none'} /> {isPinned ? 'Pinned' : 'Pin'}
            </button>

            <button
              onClick={onClose}
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                border: 'none',
                background: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--foreground-muted)',
              }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Filter input bar */}
        <div style={{ padding: '12px 24px', borderBottom: '1px solid var(--border)', background: 'var(--background)' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 12px',
              borderRadius: 8,
              background: 'var(--muted)',
              border: '1px solid var(--border)',
            }}
          >
            <Search size={14} color="var(--foreground-muted)" />
            <input
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder="Search or highlight text in this document..."
              style={{
                flex: 1,
                border: 'none',
                outline: 'none',
                background: 'transparent',
                fontSize: 13,
                fontFamily: 'inherit',
                color: 'var(--foreground)',
              }}
            />
            {filterQuery && (
              <button
                onClick={() => setFilterQuery('')}
                style={{ border: 'none', background: 'none', cursor: 'pointer', padding: 0, color: 'var(--foreground-subtle)' }}
              >
                <X size={12} />
              </button>
            )}
          </div>
        </div>

        {/* Body content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
          {isLoading ? (
            <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--foreground-muted)' }}>
              <Loader2 size={24} style={{ animation: 'spin 1s linear infinite', margin: '0 auto 12px' }} />
              <p style={{ fontSize: 14, margin: 0 }}>Loading document content...</p>
            </div>
          ) : filteredChunks.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--foreground-muted)' }}>
              <p style={{ fontSize: 14, margin: 0 }}>No matching text passages found.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              {filteredChunks.map((chunk) => {
                const isTarget = chunk.id === targetChunkId || (targetPageNumber && chunk.page_number === targetPageNumber);
                return (
                  <div
                    key={chunk.id}
                    id={`chunk-${chunk.id}`}
                    style={{
                      padding: '20px 24px',
                      borderRadius: 10,
                      background: isTarget ? 'var(--accent-4)' : 'var(--surface-elevated)',
                      border: `1.5px solid ${isTarget ? 'var(--accent-1)' : 'var(--border)'}`,
                      boxShadow: isTarget ? '0 0 0 3px rgba(99, 102, 241, 0.15)' : 'none',
                      transition: 'all 0.2s',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 12 }}>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          color: isTarget ? 'var(--accent-1)' : 'var(--foreground-muted)',
                          background: isTarget ? 'rgba(255,255,255,0.8)' : 'var(--muted)',
                          border: `1px solid ${isTarget ? 'var(--accent-3)' : 'var(--border)'}`,
                          borderRadius: 6,
                          padding: '2px 8px',
                        }}
                      >
                        Page {chunk.page_number}
                      </span>
                      {isTarget && (
                        <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--accent-1)' }}>
                          Target Match
                        </span>
                      )}
                    </div>
                    <p
                      style={{
                        fontSize: 14,
                        lineHeight: 1.7,
                        color: 'var(--foreground)',
                        margin: 0,
                        whiteSpace: 'pre-wrap',
                      }}
                    >
                      <HighlightText text={chunk.content} query={filterQuery || initialQuery} />
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
