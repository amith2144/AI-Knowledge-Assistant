import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bookmark, FileText, Pin } from 'lucide-react';
import { documentsApi } from '@/services/api';
import type { Document } from '@/types';
import DocumentViewerModal from '@/components/DocumentViewerModal';

function PinnedDocRow({ doc, onUnpin, onSelect }: { doc: Document; onUnpin: () => void; onSelect: (id: string) => void }) {
  const name = (doc.original_filename || doc.filename).replace(/\.pdf$/i, '');
  const updated = new Date(doc.upload_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  return (
    <div
      onClick={() => onSelect(doc.id)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        padding: '20px 24px',
        borderRadius: 12,
        border: '1px solid transparent',
        background: 'var(--muted)',
        transition: 'all 0.15s',
        cursor: 'pointer',
      }}
      onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = 'var(--background)'; e.currentTarget.style.boxShadow = '0 4px 16px rgba(0,0,0,0.03)'; }}
      onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'transparent'; e.currentTarget.style.background = 'var(--muted)'; e.currentTarget.style.boxShadow = 'none'; }}
    >
      <div
        style={{
          width: 40,
          height: 40,
          borderRadius: 10,
          background: 'hsl(228, 40%, 96%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <FileText size={18} color="var(--accent-2)" />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <h3 style={{ fontSize: 15, fontWeight: 600, margin: '0 0 3px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {name}
        </h3>
        <p style={{ fontSize: 13, color: 'var(--foreground-muted)', margin: 0 }}>
          {doc.page_count ? `${doc.page_count} pages · ` : ''}Updated {updated}
        </p>
      </div>
      <button
        onClick={(e) => { e.stopPropagation(); onUnpin(); }}
        aria-label={`Unpin ${name}`}
        title="Unpin"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '6px 12px',
          borderRadius: 8,
          border: '1px solid var(--border)',
          background: 'none',
          fontSize: 12,
          color: 'var(--accent-2)',
          cursor: 'pointer',
          fontFamily: 'inherit',
          fontWeight: 500,
          transition: 'all 0.12s',
          flexShrink: 0,
        }}
        onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--accent-4)'; e.currentTarget.style.borderColor = 'var(--accent-3)'; }}
        onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; e.currentTarget.style.borderColor = 'var(--border)'; }}
      >
        <Pin size={12} fill="var(--accent-2)" /> Pinned
      </button>
    </div>
  );
}

export default function PinnedDocsPage() {
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['documents', 1],
    queryFn: () => documentsApi.getAll(100, 0),
    staleTime: 10000,
    placeholderData: (previousData) => previousData,
  });

  const unpinMutation = useMutation({
    mutationFn: (id: string) => documentsApi.togglePin(id, false),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['documents'] }),
  });

  const docs = (data?.documents ?? []).filter((d: Document) => d.is_pinned);

  return (
    <div style={{ height: '100%', overflowY: 'auto' }}>
      <div style={{ maxWidth: 820, margin: '0 auto', padding: '48px 24px' }}>
        {/* Header */}
        <div style={{ marginBottom: 40 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <Bookmark size={20} color="var(--accent-2)" />
            <h1 style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.025em', margin: 0 }}>
              Pinned Documents
            </h1>
          </div>
          <p style={{ fontSize: 15, color: 'var(--foreground-muted)', margin: 0 }}>
            Quick access to your most important knowledge base files
          </p>
        </div>

        {/* Loading */}
        {isLoading && !data && (
          <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--foreground-muted)', fontSize: 14 }}>
            Loading...
          </div>
        )}

        {/* Empty state */}
        {(!isLoading || data) && docs.length === 0 && (
          <div
            style={{
              textAlign: 'center',
              padding: '80px 40px',
              borderRadius: 16,
              background: 'var(--muted)',
            }}
          >
            <Bookmark size={32} color="var(--foreground-subtle)" style={{ margin: '0 auto 20px' }} />
            <h2 style={{ fontSize: 18, fontWeight: 600, margin: '0 0 10px' }}>No pinned documents</h2>
            <p style={{ fontSize: 14, color: 'var(--foreground-muted)', margin: '0 0 4px', maxWidth: 360, marginLeft: 'auto', marginRight: 'auto' }}>
              Pin documents from the <strong>Documents</strong> page or from within any document view.
            </p>
            <p style={{ fontSize: 13, color: 'var(--foreground-subtle)', margin: 0 }}>
              Pinned documents appear here for quick access. Unpinning removes them from this list but does not delete the document.
            </p>
          </div>
        )}

        {/* Document list */}
        {(!isLoading || data) && docs.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <p style={{ fontSize: 13, color: 'var(--foreground-muted)', margin: '0 0 8px' }}>
              {docs.length} pinned document{docs.length !== 1 ? 's' : ''}
            </p>
            {docs.map((d: Document) => (
              <PinnedDocRow
                key={d.id}
                doc={d}
                onUnpin={() => unpinMutation.mutate(d.id)}
                onSelect={(id) => setSelectedDocId(id)}
              />
            ))}
          </div>
        )}
      </div>

      {selectedDocId && (
        <DocumentViewerModal
          documentId={selectedDocId}
          onClose={() => setSelectedDocId(null)}
        />
      )}
    </div>
  );
}
