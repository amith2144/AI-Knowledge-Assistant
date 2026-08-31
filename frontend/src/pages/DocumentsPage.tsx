import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { FileText, Search, Upload, Grid2X2, List, Pin, Trash2, Clock, CheckCircle2, Loader2, AlertCircle } from 'lucide-react';
import type { Document, CollectionResponse } from '@/types';
import { documentsApi, collectionsApi } from '@/services/api';
import UploadModal from '@/components/UploadModal';
import DocumentViewerModal from '@/components/DocumentViewerModal';
import { useSearchParams } from 'react-router-dom';

type ViewMode = 'grid' | 'list';
type FilterTab = 'all' | 'recent' | 'pinned' | 'processing';

function DocStatusBadge({ status }: { status: Document['status'] }) {
  if (status === 'ready') return null;
  const map: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
    pending:    { label: 'Pending',    color: 'var(--foreground-subtle)', icon: <Clock size={11} /> },
    uploading:  { label: 'Uploading',  color: 'var(--accent-2)',          icon: <Loader2 size={11} style={{ animation: 'spin 1s linear infinite' }} /> },
    processing: { label: 'Processing', color: 'var(--warning)',            icon: <Loader2 size={11} style={{ animation: 'spin 1s linear infinite' }} /> },
    indexing:   { label: 'Indexing',   color: 'var(--warning)',            icon: <Loader2 size={11} style={{ animation: 'spin 1s linear infinite' }} /> },
    failed:     { label: 'Failed',     color: 'var(--destructive)',        icon: <AlertCircle size={11} /> },
  };
  const m = map[status];
  if (!m) return null;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 11, color: m.color, fontWeight: 500 }}>
      {m.icon} {m.label}
    </span>
  );
}

function CollectionBadgeSelector({ doc, collections, onUpdateCollection }: { doc: Document, collections: CollectionResponse[], onUpdateCollection: (id: string, cid: string | null) => void }) {
  const collection = collections.find(c => c.id === doc.collection_id);
  const color = collection?.color || '#94a3b8';
  return (
    <select
      value={doc.collection_id || ''}
      onChange={(e) => onUpdateCollection(doc.id, e.target.value || null)}
      onClick={e => e.stopPropagation()}
      style={{
        padding: '2px 6px',
        borderRadius: 6,
        fontSize: 11,
        fontWeight: 600,
        background: collection ? `${color}20` : 'var(--muted)',
        color: collection ? color : 'var(--foreground-muted)',
        border: '1px solid transparent',
        outline: 'none',
        cursor: 'pointer',
        maxWidth: '100px',
        textOverflow: 'ellipsis'
      }}
    >
      <option value="">+ Collection</option>
      {collections.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
    </select>
  )
}

function TagEditor({ doc, onUpdateTags }: { doc: Document, onUpdateTags: (id: string, tags: string[]) => void }) {
  const [isEditing, setIsEditing] = useState(false);
  const [inputValue, setInputValue] = useState('');

  const tags = doc.tags || [];

  const handleAdd = () => {
    if (inputValue.trim() && !tags.includes(inputValue.trim())) {
      onUpdateTags(doc.id, [...tags, inputValue.trim()]);
    }
    setInputValue('');
    setIsEditing(false);
  };

  const handleRemove = (tag: string) => {
    onUpdateTags(doc.id, tags.filter(t => t !== tag));
  };

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, alignItems: 'center' }} onClick={e => e.stopPropagation()}>
      {tags.map(t => (
        <span key={t} style={{ fontSize: 10, padding: '2px 6px', background: 'var(--accent-4)', color: 'var(--accent-1)', borderRadius: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
          {t}
          <button onClick={(e) => { e.stopPropagation(); handleRemove(t); }} style={{ border: 'none', background: 'none', padding: 0, cursor: 'pointer', color: 'currentColor', opacity: 0.6 }}>&times;</button>
        </span>
      ))}
      {isEditing ? (
        <input
          autoFocus
          value={inputValue}
          onChange={e => setInputValue(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter') handleAdd();
            if (e.key === 'Escape') setIsEditing(false);
          }}
          onBlur={handleAdd}
          style={{ fontSize: 10, padding: '2px 6px', borderRadius: 4, border: '1px solid var(--accent-3)', width: 60, outline: 'none' }}
        />
      ) : (
        <button onClick={(e) => { e.stopPropagation(); setIsEditing(true); }} style={{ fontSize: 10, padding: '2px 6px', background: 'transparent', border: '1px dashed var(--border-strong)', color: 'var(--foreground-muted)', borderRadius: 4, cursor: 'pointer' }}>
          + Tag
        </button>
      )}
    </div>
  );
}

function DocumentCard({
  doc,
  onDelete,
  onTogglePin,
  onSelect,
  onRetry,
  collections,
  onUpdateCollection,
  onUpdateTags,
}: {
  doc: Document;
  onDelete: (id: string) => void;
  onTogglePin: (id: string, isPinned: boolean) => void;
  onSelect: (id: string) => void;
  onRetry?: (id: string) => void;
  collections: CollectionResponse[];
  onUpdateCollection: (id: string, cid: string | null) => void;
  onUpdateTags: (id: string, tags: string[]) => void;
}) {
  const name = (doc.original_filename || doc.filename).replace(/\.pdf$/i, '');
  const updatedAt = new Date(doc.upload_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  return (
    <div
      onClick={() => onSelect(doc.id)}
      style={{
        padding: '20px',
        borderRadius: 12,
        background: 'var(--muted)',
        border: '1px solid transparent',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        transition: 'all 0.15s',
        cursor: 'pointer',
        position: 'relative',
      }}
      onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = 'var(--background)'; e.currentTarget.style.boxShadow = '0 4px 16px rgba(0,0,0,0.03)'; }}
      onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'transparent'; e.currentTarget.style.background = 'var(--muted)'; e.currentTarget.style.boxShadow = 'none'; }}
    >
      {/* File type badge & Pin button */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div
          style={{
            padding: '6px 10px',
            borderRadius: 6,
            background: 'hsl(4, 72%, 96%)',
            fontSize: 10,
            fontWeight: 700,
            color: 'hsl(4, 72%, 45%)',
            letterSpacing: '0.06em',
          }}
        >
          {doc.file_type ? doc.file_type.toUpperCase() : 'PDF'}
        </div>
        <button
          onClick={(e) => { e.stopPropagation(); onTogglePin(doc.id, !doc.is_pinned); }}
          aria-label={doc.is_pinned ? `Unpin ${name}` : `Pin ${name}`}
          title={doc.is_pinned ? "Unpin document" : "Pin document"}
          style={{
            border: 'none',
            background: 'none',
            cursor: 'pointer',
            padding: 4,
            borderRadius: 6,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: doc.is_pinned ? 'var(--accent-2)' : 'var(--foreground-subtle)',
            transition: 'all 0.12s',
          }}
          onMouseEnter={(e) => { if (!doc.is_pinned) e.currentTarget.style.color = 'var(--foreground)'; }}
          onMouseLeave={(e) => { if (!doc.is_pinned) e.currentTarget.style.color = 'var(--foreground-subtle)'; }}
        >
          <Pin size={14} color={doc.is_pinned ? "var(--accent-2)" : "currentColor"} fill={doc.is_pinned ? "var(--accent-2)" : "none"} />
        </button>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <CollectionBadgeSelector doc={doc} collections={collections} onUpdateCollection={onUpdateCollection} />
      </div>

      {/* Title */}
      <div>
        <h3
          style={{
            fontSize: 14,
            fontWeight: 600,
            margin: '0 0 4px',
            lineHeight: 1.35,
            color: 'var(--foreground)',
            overflow: 'hidden',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
          }}
        >
          {name}
        </h3>
        {doc.page_count && (
          <p style={{ fontSize: 12, color: 'var(--foreground-muted)', margin: 0 }}>
            {doc.page_count} pages
          </p>
        )}
      </div>

      <div>
        <TagEditor doc={doc} onUpdateTags={onUpdateTags} />
      </div>

      {/* Footer */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto' }}>
        <div>
          {doc.status === 'ready' ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <CheckCircle2 size={11} color="var(--success)" />
              <span style={{ fontSize: 11, color: 'var(--foreground-subtle)' }}>Updated {updatedAt}</span>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <DocStatusBadge status={doc.status} />
              {doc.status === 'failed' && onRetry && (
                <button
                  onClick={(e) => { e.stopPropagation(); onRetry(doc.id); }}
                  title="Resume indexing from where it left off"
                  style={{
                    fontSize: 11,
                    fontWeight: 600,
                    color: 'var(--accent-1)',
                    background: 'var(--accent-4)',
                    border: '1px solid var(--accent-3)',
                    borderRadius: 4,
                    padding: '2px 6px',
                    cursor: 'pointer',
                  }}
                >
                  Resume
                </button>
              )}
            </div>
          )}
        </div>
        <button
          onClick={(e) => { e.stopPropagation(); onDelete(doc.id); }}
          aria-label={`Delete ${name}`}
          style={{
            width: 26,
            height: 26,
            borderRadius: 6,
            border: 'none',
            background: 'none',
            cursor: 'pointer',
            color: 'var(--foreground-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'all 0.12s',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'hsl(4,72%,96%)'; e.currentTarget.style.color = 'var(--destructive)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = 'var(--foreground-subtle)'; }}
        >
          <Trash2 size={13} />
        </button>
      </div>
    </div>
  );
}

function DocumentRow({
  doc,
  onDelete,
  onTogglePin,
  onSelect,
  collections,
  onUpdateCollection,
  onUpdateTags,
}: {
  doc: Document;
  onDelete: (id: string) => void;
  onTogglePin: (id: string, isPinned: boolean) => void;
  onSelect: (id: string) => void;
  collections: CollectionResponse[];
  onUpdateCollection: (id: string, cid: string | null) => void;
  onUpdateTags: (id: string, tags: string[]) => void;
}) {
  const name = (doc.original_filename || doc.filename).replace(/\.pdf$/i, '');
  const updatedAt = new Date(doc.upload_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  return (
    <div
      onClick={() => onSelect(doc.id)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '12px 16px',
        borderRadius: 10,
        background: 'var(--muted)',
        border: '1px solid transparent',
        transition: 'all 0.15s',
        cursor: 'pointer',
      }}
      onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = 'var(--background)'; }}
      onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'transparent'; e.currentTarget.style.background = 'var(--muted)'; }}
    >
      <FileText size={16} color="var(--foreground-muted)" style={{ flexShrink: 0 }} />
      <span style={{ flex: 1, fontSize: 14, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {name}
      </span>
      <CollectionBadgeSelector doc={doc} collections={collections} onUpdateCollection={onUpdateCollection} />
      <div style={{ minWidth: 100 }}>
        <TagEditor doc={doc} onUpdateTags={onUpdateTags} />
      </div>
      {doc.page_count && <span style={{ fontSize: 12, color: 'var(--foreground-muted)', flexShrink: 0 }}>{doc.page_count}p</span>}
      <DocStatusBadge status={doc.status} />
      <span style={{ fontSize: 12, color: 'var(--foreground-subtle)', flexShrink: 0 }}>{updatedAt}</span>
      <button
        onClick={(e) => { e.stopPropagation(); onTogglePin(doc.id, !doc.is_pinned); }}
        aria-label={doc.is_pinned ? `Unpin ${name}` : `Pin ${name}`}
        title={doc.is_pinned ? "Unpin document" : "Pin document"}
        style={{
          border: 'none',
          background: 'none',
          cursor: 'pointer',
          padding: 4,
          borderRadius: 6,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          color: doc.is_pinned ? 'var(--accent-2)' : 'var(--foreground-subtle)',
          transition: 'all 0.12s',
        }}
      >
        <Pin size={14} color={doc.is_pinned ? "var(--accent-2)" : "currentColor"} fill={doc.is_pinned ? "var(--accent-2)" : "none"} />
      </button>
      <button
        onClick={(e) => { e.stopPropagation(); onDelete(doc.id); }}
        aria-label={`Delete ${name}`}
        style={{
          width: 26, height: 26, borderRadius: 6, border: 'none', background: 'none',
          cursor: 'pointer', color: 'var(--foreground-subtle)', display: 'flex',
          alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'all 0.12s',
        }}
        onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--destructive)'; }}
        onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--foreground-subtle)'; }}
      >
        <Trash2 size={13} />
      </button>
    </div>
  );
}

export default function DocumentsPage() {
  const [searchQ, setSearchQ] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [showUpload, setShowUpload] = useState(false);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [searchParams, setSearchParams] = useSearchParams();
  
  const collectionFilterId = searchParams.get('collection_id');
  const tagFilters = searchParams.getAll('tag');
  
  const limit = 24;
  const offset = (page - 1) * limit;

  const queryClient = useQueryClient();

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['documents', page],
    queryFn: () => documentsApi.getAll(limit, offset),
    staleTime: 10000,
    placeholderData: (previousData) => previousData,
  });

  const { data: collections = [] } = useQuery({
    queryKey: ['collections'],
    queryFn: collectionsApi.getAll,
  });

  const { data: availableTags = [] } = useQuery({
    queryKey: ['tags'],
    queryFn: documentsApi.getTags,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => documentsApi.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['documents'] }),
  });

  const pinMutation = useMutation({
    mutationFn: ({ id, is_pinned }: { id: string; is_pinned: boolean }) => documentsApi.togglePin(id, is_pinned),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['documents'] }),
  });

  const retryMutation = useMutation({
    mutationFn: (id: string) => documentsApi.retry(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['documents'] }),
  });

  const updateCollectionMutation = useMutation({
    mutationFn: ({ id, collection_id }: { id: string, collection_id: string | null }) => documentsApi.updateCollection(id, collection_id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['documents'] }),
  });

  const updateTagsMutation = useMutation({
    mutationFn: ({ id, tags }: { id: string, tags: string[] }) => documentsApi.updateTags(id, tags),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['documents'] }),
  });

  const docs = data?.documents ?? [];
  const total = data?.total ?? 0;

  const filtered = docs.filter((d) => {
    const displayName = d.original_filename || d.filename;
    const matchSearch = !searchQ || displayName.toLowerCase().includes(searchQ.toLowerCase());
    if (!matchSearch) return false;
    
    // Apply collection filter from URL if present
    if (collectionFilterId && d.collection_id !== collectionFilterId) return false;
    
    // Apply tag filters from URL if present (document must have ALL selected tags)
    if (tagFilters.length > 0) {
      if (!d.tags) return false;
      for (const tag of tagFilters) {
        if (!d.tags.includes(tag)) return false;
      }
    }
    
    if (filterTab === 'pinned') return d.is_pinned;
    if (filterTab === 'processing') return d.status !== 'ready' && d.status !== 'failed';
    return true;
  }).sort((a, b) => {
    if (filterTab === 'recent') return new Date(b.upload_date).getTime() - new Date(a.upload_date).getTime();
    return new Date(b.upload_date).getTime() - new Date(a.upload_date).getTime();
  });

  const totalPages = Math.ceil(total / limit);

  return (
    <div style={{ height: '100%', overflowY: 'auto' }}>
      <div style={{ maxWidth: 1080, margin: '0 auto', padding: '48px 24px' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 32 }}>
          <div>
            <h1 style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.025em', margin: '0 0 6px' }}>
              Documents
            </h1>
            <p style={{ fontSize: 15, color: 'var(--foreground-muted)', margin: 0 }}>
              Your company's knowledge base · {total} document{total !== 1 ? 's' : ''}
            </p>
          </div>
          <button
            onClick={() => setShowUpload(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '10px 20px',
              borderRadius: 10,
              border: 'none',
              background: 'var(--accent-1)',
              color: 'white',
              fontSize: 14,
              fontWeight: 600,
              cursor: 'pointer',
              fontFamily: 'inherit',
              transition: 'all 0.15s',
            }}
          >
            <Upload size={16} /> Upload
          </button>
        </div>
        
        {/* Active Filters */}
        {(collectionFilterId || tagFilters.length > 0) && (
          <div style={{ marginBottom: 24, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            {collectionFilterId && (
              <div style={{ 
                display: 'inline-flex', alignItems: 'center', gap: 8, padding: '6px 12px', 
                background: 'var(--accent-4)', border: '1px solid var(--accent-3)', 
                borderRadius: 20, fontSize: 13, color: 'var(--accent-1)' 
              }}>
                <span>Filtered by Collection: <strong>{collections.find(c => c.id === collectionFilterId)?.name || 'Unknown'}</strong></span>
                <button 
                  onClick={() => {
                    searchParams.delete('collection_id');
                    setSearchParams(searchParams);
                  }}
                  style={{ 
                    background: 'none', border: 'none', padding: 0, cursor: 'pointer', 
                    color: 'var(--accent-2)', display: 'flex', alignItems: 'center' 
                  }}
                  aria-label="Clear collection filter"
                >
                  &times;
                </button>
              </div>
            )}
            {tagFilters.map(tag => (
              <div key={tag} style={{ 
                display: 'inline-flex', alignItems: 'center', gap: 8, padding: '6px 12px', 
                background: 'var(--accent-4)', border: '1px solid var(--accent-3)', 
                borderRadius: 20, fontSize: 13, color: 'var(--accent-1)' 
              }}>
                <span>Tag: <strong>{tag}</strong></span>
                <button 
                  onClick={() => {
                    const newTags = tagFilters.filter(t => t !== tag);
                    searchParams.delete('tag');
                    newTags.forEach(t => searchParams.append('tag', t));
                    setSearchParams(searchParams);
                  }}
                  style={{ 
                    background: 'none', border: 'none', padding: 0, cursor: 'pointer', 
                    color: 'var(--accent-2)', display: 'flex', alignItems: 'center' 
                  }}
                  aria-label={`Clear tag ${tag}`}
                >
                  &times;
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Search bar & Dropdowns */}
        <div style={{ marginBottom: 24, display: 'flex', gap: 12 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '12px 16px',
              borderRadius: 12,
              background: 'var(--muted)',
              border: '1px solid transparent',
              transition: 'all 0.2s',
              flex: 1,
            }}
          >
            <Search size={16} color="var(--foreground-muted)" />
            <input
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              placeholder="Search documents..."
              style={{
                flex: 1,
                border: 'none',
                outline: 'none',
                background: 'transparent',
                fontSize: 14,
                fontFamily: 'inherit',
                color: 'var(--foreground)',
              }}
            />
          </div>
          
          <select
            value=""
            onChange={(e) => {
              if (e.target.value && !tagFilters.includes(e.target.value)) {
                searchParams.append('tag', e.target.value);
                setSearchParams(searchParams);
              }
            }}
            style={{
              padding: '0 16px',
              borderRadius: 12,
              border: '1px solid transparent',
              background: 'var(--muted)',
              color: 'var(--foreground)',
              fontSize: 14,
              outline: 'none',
              cursor: 'pointer',
              fontFamily: 'inherit',
              minWidth: 140,
            }}
          >
            <option value="">+ Add Tag Filter</option>
            {availableTags.map(t => (
              <option key={t} value={t} disabled={tagFilters.includes(t)}>{t}</option>
            ))}
          </select>
        </div>

        {/* Filter bar & view toggle */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
          {/* Filter tabs */}
          <div style={{ display: 'flex', gap: 6 }}>
            {(['all', 'recent', 'pinned', 'processing'] as FilterTab[]).map((tab) => (
              <button
                key={tab}
                onClick={() => setFilterTab(tab)}
                style={{
                  padding: '6px 14px',
                  borderRadius: 8,
                  border: 'none',
                  background: filterTab === tab ? 'var(--accent-4)' : 'transparent',
                  color: filterTab === tab ? 'var(--accent-1)' : 'var(--foreground-muted)',
                  fontSize: 13,
                  fontWeight: filterTab === tab ? 600 : 400,
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  textTransform: 'capitalize',
                  transition: 'all 0.12s',
                }}
              >
                {tab === 'all' ? 'All documents' : tab}
              </button>
            ))}
          </div>

          {/* View mode buttons */}
          <div style={{ display: 'flex', gap: 4, background: 'var(--muted)', padding: 3, borderRadius: 8 }}>
            <button
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              style={{
                padding: '5px 8px',
                borderRadius: 6,
                border: 'none',
                background: viewMode === 'grid' ? 'var(--surface-elevated)' : 'transparent',
                color: viewMode === 'grid' ? 'var(--foreground)' : 'var(--foreground-muted)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <Grid2X2 size={15} />
            </button>
            <button
              onClick={() => setViewMode('list')}
              aria-label="List view"
              style={{
                padding: '5px 8px',
                borderRadius: 6,
                border: 'none',
                background: viewMode === 'list' ? 'var(--surface-elevated)' : 'transparent',
                color: viewMode === 'list' ? 'var(--foreground)' : 'var(--foreground-muted)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <List size={15} />
            </button>
          </div>
        </div>

        {/* Document list/grid */}
        {isLoading && !data ? (
          <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--foreground-muted)' }}>
            <Loader2 size={24} style={{ animation: 'spin 1s linear infinite', margin: '0 auto 12px' }} />
            <p style={{ fontSize: 14, margin: 0 }}>Loading documents...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '80px 0' }}>
            <FileText size={32} color="var(--foreground-subtle)" style={{ margin: '0 auto 16px' }} />
            <p style={{ fontSize: 16, fontWeight: 500, margin: '0 0 8px' }}>No documents found</p>
            <p style={{ fontSize: 14, color: 'var(--foreground-muted)', margin: '0 0 24px' }}>
              {searchQ ? 'Try a different search term.' : 'Upload your first document to get started.'}
            </p>
            {!searchQ && (
              <button onClick={() => setShowUpload(true)} style={{ padding: '10px 24px', borderRadius: 10, border: 'none', background: 'var(--accent-1)', color: 'white', fontSize: 14, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
                Upload document
              </button>
            )}
          </div>
        ) : viewMode === 'grid' ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 14, opacity: isFetching ? 0.6 : 1, transition: 'opacity 0.2s' }}>
            {filtered.map((d) => (
              <DocumentCard
                key={d.id}
                doc={d}
                onDelete={(id) => deleteMutation.mutate(id)}
                onTogglePin={(id, isPinned) => pinMutation.mutate({ id, is_pinned: isPinned })}
                onSelect={(id) => setSelectedDocId(id)}
                onRetry={(id) => retryMutation.mutate(id)}
                collections={collections}
                onUpdateCollection={(id, cid) => updateCollectionMutation.mutate({ id, collection_id: cid })}
                onUpdateTags={(id, tags) => updateTagsMutation.mutate({ id, tags })}
              />
            ))}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, opacity: isFetching ? 0.6 : 1, transition: 'opacity 0.2s' }}>
            {filtered.map((d) => (
              <DocumentRow
                key={d.id}
                doc={d}
                onDelete={(id) => deleteMutation.mutate(id)}
                onTogglePin={(id, isPinned) => pinMutation.mutate({ id, is_pinned: isPinned })}
                onSelect={(id) => setSelectedDocId(id)}
                collections={collections}
                onUpdateCollection={(id, cid) => updateCollectionMutation.mutate({ id, collection_id: cid })}
                onUpdateTags={(id, tags) => updateTagsMutation.mutate({ id, tags })}
              />
            ))}
          </div>
        )}

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginTop: 40, paddingBottom: 20 }}>
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              style={{
                padding: '8px 16px',
                borderRadius: 8,
                border: '1px solid var(--border)',
                background: page === 1 ? 'transparent' : 'var(--surface-elevated)',
                color: page === 1 ? 'var(--foreground-muted)' : 'var(--foreground)',
                cursor: page === 1 ? 'not-allowed' : 'pointer',
                fontSize: 13,
                fontWeight: 500,
                transition: 'all 0.15s',
                opacity: page === 1 ? 0.5 : 1
              }}
            >
              Previous
            </button>
            <span style={{ fontSize: 13, color: 'var(--foreground-muted)', fontWeight: 500 }}>
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              style={{
                padding: '8px 16px',
                borderRadius: 8,
                border: '1px solid var(--border)',
                background: page === totalPages ? 'transparent' : 'var(--surface-elevated)',
                color: page === totalPages ? 'var(--foreground-muted)' : 'var(--foreground)',
                cursor: page === totalPages ? 'not-allowed' : 'pointer',
                fontSize: 13,
                fontWeight: 500,
                transition: 'all 0.15s',
                opacity: page === totalPages ? 0.5 : 1
              }}
            >
              Next
            </button>
          </div>
        )}
      </div>

      {showUpload && (
        <UploadModal
          onClose={() => setShowUpload(false)}
          onComplete={() => queryClient.invalidateQueries({ queryKey: ['documents'] })}
        />
      )}

      {selectedDocId && (
        <DocumentViewerModal
          documentId={selectedDocId}
          initialQuery={searchQ}
          onClose={() => setSelectedDocId(null)}
        />
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
    </div>
  );
}
