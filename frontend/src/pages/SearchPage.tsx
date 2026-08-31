import { useState, useRef } from 'react';
import { Search, FileText, ArrowRight, Loader2, Check } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { searchApi, collectionsApi, documentsApi } from '@/services/api';
import type { SearchResult } from '@/types';
import HighlightText from '@/components/HighlightText';
import DocumentViewerModal from '@/components/DocumentViewerModal';

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  
  const [selectedCollectionId, setSelectedCollectionId] = useState<string>('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [tagSearchQuery, setTagSearchQuery] = useState('');
  
  const [selectedResult, setSelectedResult] = useState<{ documentId: string; chunkId?: string; pageNumber?: number } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const { data: collections = [] } = useQuery({
    queryKey: ['collections'],
    queryFn: collectionsApi.getAll,
  });

  const { data: allTags = [] } = useQuery({
    queryKey: ['tags'],
    queryFn: documentsApi.getTags,
  });

  const handleSearch = async (q: string) => {
    if (!q.trim()) return;
    setIsLoading(true);
    setHasSearched(true);
    try {
      const res = await searchApi.query(q, selectedCollectionId || null, selectedTags);
      setResults(res);
    } catch {
      setResults([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleSearch(query);
  };

  const toggleTag = (tag: string) => {
    setSelectedTags(prev => 
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

  const filteredTags = allTags.filter(tag => tag.toLowerCase().includes(tagSearchQuery.toLowerCase()));

  return (
    <div style={{ height: '100%', display: 'flex', overflow: 'hidden' }}>
      
      {/* Sidebar Filters */}
      <div style={{
        width: 260,
        flexShrink: 0,
        borderRight: '1px solid var(--border)',
        background: 'var(--background)',
        overflowY: 'auto',
        padding: '32px 20px',
        display: 'flex',
        flexDirection: 'column',
        gap: 32
      }}>
        <div>
          <h2 style={{ fontSize: 13, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--foreground-muted)', margin: '0 0 12px' }}>
            Collection
          </h2>
          <select
            value={selectedCollectionId}
            onChange={(e) => setSelectedCollectionId(e.target.value)}
            style={{
              width: '100%',
              padding: '8px 12px',
              borderRadius: 8,
              border: '1px solid var(--border)',
              background: 'var(--surface-elevated)',
              color: 'var(--foreground)',
              fontSize: 14,
              outline: 'none',
              cursor: 'pointer',
              fontFamily: 'inherit',
            }}
          >
            <option value="">All Collections</option>
            {collections.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>

        {allTags.length > 0 && (
          <div>
            <h2 style={{ fontSize: 13, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--foreground-muted)', margin: '0 0 12px' }}>
              Tags
            </h2>

            {allTags.length > 0 && (
              <input
                type="text"
                placeholder="Search tags..."
                value={tagSearchQuery}
                onChange={(e) => setTagSearchQuery(e.target.value)}
                style={{
                  width: '100%',
                  padding: '6px 10px',
                  borderRadius: 6,
                  border: '1px solid var(--border)',
                  background: 'var(--surface-elevated)',
                  color: 'var(--foreground)',
                  fontSize: 13,
                  outline: 'none',
                  marginBottom: 12,
                  fontFamily: 'inherit',
                }}
              />
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 300, overflowY: 'auto' }}>
              {filteredTags.map(tag => {
                const isSelected = selectedTags.includes(tag);
                return (
                  <label 
                    key={tag}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '6px 8px',
                      borderRadius: 6,
                      cursor: 'pointer',
                      fontSize: 14,
                      color: isSelected ? 'var(--foreground)' : 'var(--foreground-subtle)',
                      background: isSelected ? 'var(--muted)' : 'transparent',
                      transition: 'all 0.1s'
                    }}
                    onMouseEnter={e => { if(!isSelected) e.currentTarget.style.background = 'var(--muted)'; }}
                    onMouseLeave={e => { if(!isSelected) e.currentTarget.style.background = 'transparent'; }}
                  >
                    <div style={{
                      width: 16,
                      height: 16,
                      borderRadius: 4,
                      border: `1.5px solid ${isSelected ? 'var(--accent-2)' : 'var(--border)'}`,
                      background: isSelected ? 'var(--accent-2)' : 'transparent',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      {isSelected && <Check size={12} color="white" strokeWidth={3} />}
                    </div>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {tag}
                    </span>
                    <input 
                      type="checkbox" 
                      checked={isSelected}
                      onChange={() => toggleTag(tag)}
                      style={{ display: 'none' }}
                    />
                  </label>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Main Content */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        <div style={{ maxWidth: 740, margin: '0 auto', padding: '56px 32px' }}>
          
          <div style={{ textAlign: 'center', marginBottom: 40 }}>
            <h1 style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.025em', margin: '0 0 8px' }}>
              Search
            </h1>
            <p style={{ fontSize: 15, color: 'var(--foreground-muted)', margin: 0 }}>
              Find anything in your company's knowledge
            </p>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '16px 20px',
              borderRadius: 16,
              border: '1px solid transparent',
              background: 'var(--muted)',
              boxShadow: 'none',
              marginBottom: 40,
              transition: 'all 0.2s',
            }}
            onFocusCapture={(e) => { e.currentTarget.style.background = 'var(--surface-elevated)'; e.currentTarget.style.boxShadow = '0 8px 32px rgba(0,0,0,0.06)'; }}
            onBlurCapture={(e) => { e.currentTarget.style.background = 'var(--muted)'; e.currentTarget.style.boxShadow = 'none'; }}
          >
            <Search size={18} color="var(--foreground-muted)" style={{ flexShrink: 0 }} />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Search your company knowledge..."
              autoFocus
              style={{
                flex: 1,
                border: 'none',
                outline: 'none',
                background: 'transparent',
                fontSize: 16,
                fontFamily: 'inherit',
                color: 'var(--foreground)',
              }}
            />
            <button
              onClick={() => handleSearch(query)}
              disabled={!query.trim() || isLoading}
              style={{
                padding: '8px 20px',
                borderRadius: 10,
                border: 'none',
                background: query.trim() ? 'var(--accent-1)' : 'var(--border)',
                color: query.trim() ? 'white' : 'var(--foreground-subtle)',
                fontSize: 14,
                fontWeight: 600,
                cursor: query.trim() ? 'pointer' : 'not-allowed',
                fontFamily: 'inherit',
                transition: 'all 0.15s',
                flexShrink: 0,
              }}
            >
              Search
            </button>
          </div>

          {isLoading && (
            <div style={{ textAlign: 'center', padding: '40px 0' }}>
              <Loader2 size={24} color="var(--accent-2)" style={{ animation: 'spin 1s linear infinite', margin: '0 auto 12px' }} />
              <p style={{ fontSize: 14, color: 'var(--foreground-muted)', margin: 0 }}>Searching...</p>
            </div>
          )}

          {!isLoading && hasSearched && results.length === 0 && (
            <div style={{ textAlign: 'center', padding: '60px 0' }}>
              <FileText size={28} color="var(--foreground-subtle)" style={{ margin: '0 auto 16px' }} />
              <p style={{ fontSize: 16, fontWeight: 500, margin: '0 0 6px' }}>No results found</p>
              <p style={{ fontSize: 14, color: 'var(--foreground-muted)', margin: 0 }}>
                Try different search terms or check your filters.
              </p>
            </div>
          )}

          {!isLoading && results.length > 0 && (
            <div>
              <p style={{ fontSize: 13, color: 'var(--foreground-muted)', margin: '0 0 16px' }}>
                {results.length} result{results.length !== 1 ? 's' : ''}
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {results.map((r, i) => (
                  <div
                    key={i}
                    onClick={() => r.document_id && setSelectedResult({ documentId: r.document_id, chunkId: r.chunk_id, pageNumber: r.page_number })}
                    style={{
                      padding: '24px',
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
                      style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 10 }}
                    >
                      <div>
                        <h3 style={{ fontSize: 14, fontWeight: 600, margin: '0 0 3px' }}>
                          {r.document_filename}
                        </h3>
                        {r.page_number && (
                          <span style={{ fontSize: 12, color: 'var(--accent-2)', fontWeight: 500 }}>
                            Page {r.page_number}
                          </span>
                        )}
                      </div>
                      <button
                        onClick={(e) => { e.stopPropagation(); r.document_id && setSelectedResult({ documentId: r.document_id, chunkId: r.chunk_id, pageNumber: r.page_number }); }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                          padding: '5px 12px',
                          borderRadius: 8,
                          border: '1px solid var(--border)',
                          background: 'none',
                          fontSize: 12,
                          fontWeight: 500,
                          color: 'var(--accent-2)',
                          cursor: 'pointer',
                          fontFamily: 'inherit',
                          flexShrink: 0,
                          transition: 'all 0.12s',
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--accent-4)'; e.currentTarget.style.borderColor = 'var(--accent-3)'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; e.currentTarget.style.borderColor = 'var(--border)'; }}
                      >
                        Open <ArrowRight size={12} />
                      </button>
                    </div>
                    <p
                      style={{
                        fontSize: 13,
                        lineHeight: 1.65,
                        color: 'var(--foreground)',
                        margin: 0,
                        display: '-webkit-box',
                        WebkitLineClamp: 3,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      <HighlightText text={r.chunk_text} query={query} />
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      </div>

      {selectedResult && (
        <DocumentViewerModal
          documentId={selectedResult.documentId}
          initialQuery={query}
          targetChunkId={selectedResult.chunkId}
          targetPageNumber={selectedResult.pageNumber}
          onClose={() => setSelectedResult(null)}
        />
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
    </div>
  );
}
