import { useRef, useEffect, useState, KeyboardEvent } from 'react';
import { ArrowUp, Paperclip, Square, SlidersHorizontal, Check } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { collectionsApi, documentsApi } from '@/services/api';

interface ChatComposerProps {
  onSend: (text: string, collectionId?: string, tags?: string[]) => void;
  onAttach?: () => void;
  isLoading?: boolean;
  onStop?: () => void;
  placeholder?: string;
}

export default function ChatComposer({
  onSend,
  onAttach,
  isLoading,
  onStop,
  placeholder = 'Ask anything about your company...',
}: ChatComposerProps) {
  const [text, setText] = useState('');
  
  // Filter state
  const [showFilters, setShowFilters] = useState(false);
  const [collectionId, setCollectionId] = useState<string>('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [tagSearchQuery, setTagSearchQuery] = useState('');
  
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const filtersRef = useRef<HTMLDivElement>(null);

  const { data: collections = [] } = useQuery({
    queryKey: ['collections'],
    queryFn: collectionsApi.getAll,
  });

  const { data: allTags = [] } = useQuery({
    queryKey: ['tags'],
    queryFn: documentsApi.getTags,
  });

  // Auto-resize textarea
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = `${Math.min(ta.scrollHeight, 200)}px`;
  }, [text]);

  // Click outside to close filters
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (filtersRef.current && !filtersRef.current.contains(event.target as Node)) {
        setShowFilters(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;
    onSend(trimmed, collectionId || undefined, selectedTags.length > 0 ? selectedTags : undefined);
    setText('');
    setShowFilters(false); // Close filters after sending
  };

  const toggleTag = (tag: string) => {
    setSelectedTags(prev => 
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

  const canSend = text.trim().length > 0 && !isLoading;
  const hasActiveFilters = collectionId !== '' || selectedTags.length > 0;

  const filteredTags = allTags.filter(tag => tag.toLowerCase().includes(tagSearchQuery.toLowerCase()));

  return (
    <div
      style={{
        padding: '0 24px 32px',
        background: 'var(--background)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          gap: 8,
          padding: '10px 12px 10px 14px',
          borderRadius: 14,
          border: '1.5px solid var(--border-strong)',
          background: 'var(--background)',
          transition: 'border-color 0.15s',
          position: 'relative'
        }}
        onFocusCapture={(e) => {
          const el = e.currentTarget;
          el.style.borderColor = 'var(--accent-3)';
        }}
        onBlurCapture={(e) => {
          const el = e.currentTarget;
          el.style.borderColor = 'var(--border-strong)';
        }}
      >
        {/* Attachment */}
        <button
          onClick={onAttach}
          aria-label="Upload document"
          title="Upload document to knowledge base"
          style={{
            width: 30,
            height: 30,
            borderRadius: 8,
            border: 'none',
            background: 'none',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--foreground-muted)',
            flexShrink: 0,
            alignSelf: 'flex-end',
            marginBottom: 1,
            transition: 'color 0.15s'
          }}
          onMouseEnter={e => e.currentTarget.style.color = 'var(--foreground)'}
          onMouseLeave={e => e.currentTarget.style.color = 'var(--foreground-muted)'}
        >
          <Paperclip size={16} />
        </button>

        {/* Filter Popover Button */}
        <div ref={filtersRef} style={{ position: 'relative', alignSelf: 'flex-end', marginBottom: 1 }}>
          <button
            onClick={() => setShowFilters(!showFilters)}
            aria-label="Filter context"
            title="Filter by Collection and Tags"
            style={{
              width: 30,
              height: 30,
              borderRadius: 8,
              border: 'none',
              background: hasActiveFilters ? 'var(--accent-4)' : 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: hasActiveFilters ? 'var(--accent-1)' : 'var(--foreground-muted)',
              flexShrink: 0,
              transition: 'all 0.15s'
            }}
            onMouseEnter={e => { if(!hasActiveFilters) e.currentTarget.style.color = 'var(--foreground)' }}
            onMouseLeave={e => { if(!hasActiveFilters) e.currentTarget.style.color = 'var(--foreground-muted)' }}
          >
            <SlidersHorizontal size={16} />
          </button>

          {/* Filter Menu */}
          {showFilters && (
            <div style={{
              position: 'absolute',
              bottom: '100%',
              left: 0,
              marginBottom: 12,
              width: 240,
              background: 'var(--surface-elevated)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              padding: 16,
              boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
              zIndex: 50,
              display: 'flex',
              flexDirection: 'column',
              gap: 16
            }}>
              <div>
                <h3 style={{ fontSize: 12, fontWeight: 600, color: 'var(--foreground-subtle)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Collection
                </h3>
                <select
                  value={collectionId}
                  onChange={(e) => setCollectionId(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                    background: 'var(--background)',
                    color: 'var(--foreground)',
                    fontSize: 13,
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
                  <h3 style={{ fontSize: 12, fontWeight: 600, color: 'var(--foreground-subtle)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Tags
                  </h3>
                  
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
                        background: 'var(--background)',
                        color: 'var(--foreground)',
                        fontSize: 12,
                        outline: 'none',
                        marginBottom: 8,
                        fontFamily: 'inherit',
                      }}
                    />
                  )}
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 160, overflowY: 'auto' }}>
                    {filteredTags.map(tag => {
                      const isSelected = selectedTags.includes(tag);
                      return (
                        <label 
                          key={tag}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            padding: '4px 6px',
                            borderRadius: 6,
                            cursor: 'pointer',
                            fontSize: 13,
                            color: isSelected ? 'var(--foreground)' : 'var(--foreground-subtle)',
                            background: isSelected ? 'var(--muted)' : 'transparent',
                            transition: 'all 0.1s'
                          }}
                        >
                          <div style={{
                            width: 14,
                            height: 14,
                            borderRadius: 4,
                            border: `1px solid ${isSelected ? 'var(--accent-2)' : 'var(--border)'}`,
                            background: isSelected ? 'var(--accent-2)' : 'transparent',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0
                          }}>
                            {isSelected && <Check size={10} color="white" strokeWidth={3} />}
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
          )}
        </div>

        {/* Textarea */}
        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={isLoading}
          rows={1}
          style={{
            flex: 1,
            border: 'none',
            outline: 'none',
            resize: 'none',
            background: 'transparent',
            fontFamily: 'inherit',
            fontSize: 14,
            color: 'var(--foreground)',
            lineHeight: 1.55,
            minHeight: 24,
            maxHeight: 200,
            padding: '0 8px',
          }}
        />

        {/* Send / Stop */}
        {isLoading ? (
          <button
            onClick={onStop}
            aria-label="Stop generation"
            style={{
              width: 30,
              height: 30,
              borderRadius: 8,
              border: 'none',
              background: 'var(--muted)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--foreground-muted)',
              flexShrink: 0,
              alignSelf: 'flex-end',
            }}
          >
            <Square size={12} fill="currentColor" />
          </button>
        ) : (
          <button
            onClick={handleSend}
            disabled={!canSend}
            aria-label="Send message"
            style={{
              width: 30,
              height: 30,
              borderRadius: 8,
              border: 'none',
              background: canSend ? 'var(--accent-1)' : 'var(--border)',
              cursor: canSend ? 'pointer' : 'not-allowed',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: canSend ? 'white' : 'var(--foreground-subtle)',
              flexShrink: 0,
              alignSelf: 'flex-end',
              transition: 'all 0.15s',
            }}
          >
            <ArrowUp size={15} strokeWidth={2.5} />
          </button>
        )}
      </div>
      <p
        style={{
          fontSize: 11,
          color: 'var(--foreground-subtle)',
          margin: '6px 4px 0',
          textAlign: 'center',
        }}
      >
        Press Enter to send · Shift+Enter for newline
      </p>
    </div>
  );
}
