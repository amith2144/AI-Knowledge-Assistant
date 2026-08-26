import { useState, useRef } from 'react';
import { Search, FileText, ArrowRight, Loader2 } from 'lucide-react';
import { searchApi } from '@/services/api';
import type { SearchResult } from '@/types';
import HighlightText from '@/components/HighlightText';
import DocumentViewerModal from '@/components/DocumentViewerModal';

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [selectedResult, setSelectedResult] = useState<{ documentId: string; chunkId?: string; pageNumber?: number } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSearch = async (q: string) => {
    if (!q.trim()) return;
    setIsLoading(true);
    setHasSearched(true);
    try {
      const res = await searchApi.query(q);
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

  return (
    <div style={{ height: '100%', overflowY: 'auto' }}>
      <div style={{ maxWidth: 740, margin: '0 auto', padding: '56px 24px' }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <h1 style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.025em', margin: '0 0 8px' }}>
            Search
          </h1>
          <p style={{ fontSize: 15, color: 'var(--foreground-muted)', margin: 0 }}>
            Find anything in your company's knowledge
          </p>
        </div>

        {/* Search input */}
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

        {/* Loading */}
        {isLoading && (
          <div style={{ textAlign: 'center', padding: '40px 0' }}>
            <Loader2 size={24} color="var(--accent-2)" style={{ animation: 'spin 1s linear infinite', margin: '0 auto 12px' }} />
            <p style={{ fontSize: 14, color: 'var(--foreground-muted)', margin: 0 }}>Searching...</p>
          </div>
        )}

        {/* No results */}
        {!isLoading && hasSearched && results.length === 0 && (
          <div style={{ textAlign: 'center', padding: '60px 0' }}>
            <FileText size={28} color="var(--foreground-subtle)" style={{ margin: '0 auto 16px' }} />
            <p style={{ fontSize: 16, fontWeight: 500, margin: '0 0 6px' }}>No results found</p>
            <p style={{ fontSize: 14, color: 'var(--foreground-muted)', margin: 0 }}>
              Try different search terms or upload more documents.
            </p>
          </div>
        )}

        {/* Results */}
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

        {/* Empty state — no search yet */}
        {!hasSearched && !isLoading && (
          <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--foreground-subtle)' }}>
            <Search size={28} style={{ margin: '0 auto 16px' }} />
            <p style={{ fontSize: 14, margin: 0 }}>
              Enter a question or keyword to search across all documents
            </p>
          </div>
        )}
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
