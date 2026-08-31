import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Library, Search, Plus, Trash2, Edit2, Loader2 } from 'lucide-react';
import { collectionsApi } from '@/services/api';
import type { CollectionResponse, CollectionCreate, CollectionUpdate } from '@/types';
import { useNavigate } from 'react-router-dom';

function CollectionCard({
  collection,
  onEdit,
  onDelete,
}: {
  collection: CollectionResponse;
  onEdit: (c: CollectionResponse) => void;
  onDelete: (id: string) => void;
}) {
  const createdAt = new Date(collection.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const badgeColor = collection.color || 'var(--accent-1)';
  const navigate = useNavigate();

  return (
    <div
      onClick={() => navigate(`/documents?collection_id=${collection.id}`)}
      style={{
        padding: '20px',
        borderRadius: 12,
        background: 'var(--muted)',
        border: '1px solid transparent',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        transition: 'all 0.15s',
        position: 'relative',
      }}
      onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = 'var(--background)'; e.currentTarget.style.boxShadow = '0 4px 16px rgba(0,0,0,0.03)'; }}
      onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'transparent'; e.currentTarget.style.background = 'var(--muted)'; e.currentTarget.style.boxShadow = 'none'; }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 12, height: 12, borderRadius: '50%', background: badgeColor }} />
          <h3
            style={{
              fontSize: 15,
              fontWeight: 600,
              margin: 0,
              lineHeight: 1.35,
              color: 'var(--foreground)',
            }}
          >
            {collection.name}
          </h3>
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          <button
            onClick={(e) => { e.stopPropagation(); onEdit(collection); }}
            aria-label={`Edit ${collection.name}`}
            style={{
              width: 26, height: 26, borderRadius: 6, border: 'none', background: 'none',
              cursor: 'pointer', color: 'var(--foreground-subtle)', display: 'flex',
              alignItems: 'center', justifyContent: 'center', transition: 'all 0.12s',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--surface-elevated)'; e.currentTarget.style.color = 'var(--foreground)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = 'var(--foreground-subtle)'; }}
          >
            <Edit2 size={13} />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(collection.id); }}
            aria-label={`Delete ${collection.name}`}
            style={{
              width: 26, height: 26, borderRadius: 6, border: 'none', background: 'none',
              cursor: 'pointer', color: 'var(--foreground-subtle)', display: 'flex',
              alignItems: 'center', justifyContent: 'center', transition: 'all 0.12s',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.background = 'hsl(4,72%,96%)'; e.currentTarget.style.color = 'var(--destructive)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = 'var(--foreground-subtle)'; }}
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>
      
      <p style={{ fontSize: 13, color: 'var(--foreground-muted)', margin: 0, minHeight: 40 }}>
        {collection.description || 'No description provided.'}
      </p>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto', paddingTop: 12, borderTop: '1px solid var(--border)' }}>
        <span style={{ fontSize: 12, color: 'var(--foreground-subtle)' }}>Created {createdAt}</span>
        <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--accent-1)', background: 'var(--accent-4)', padding: '2px 8px', borderRadius: 12 }}>
          {collection.document_count} document{collection.document_count !== 1 ? 's' : ''}
        </div>
      </div>
    </div>
  );
}

function CollectionModal({
  collection,
  onClose,
  onSave,
}: {
  collection?: CollectionResponse | null;
  onClose: () => void;
  onSave: (data: CollectionCreate | CollectionUpdate) => void;
}) {
  const [name, setName] = useState(collection?.name || '');
  const [description, setDescription] = useState(collection?.description || '');
  const [color, setColor] = useState(collection?.color || '#3b82f6');
  
  const isEdit = !!collection;

  const handleSave = () => {
    if (!name.trim()) return;
    onSave({ name, description, color });
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24,
    }}>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)' }} onClick={onClose} />
      
      <div style={{
        position: 'relative', width: '100%', maxWidth: 440, background: 'var(--background)', borderRadius: 16,
        boxShadow: '0 20px 40px rgba(0,0,0,0.1)', overflow: 'hidden', display: 'flex', flexDirection: 'column',
      }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)' }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>{isEdit ? 'Edit Collection' : 'Create Collection'}</h2>
        </div>
        
        <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--foreground)', marginBottom: 6 }}>Name</label>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. HR Policies"
              style={{
                width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--muted)',
                fontSize: 14, outline: 'none', transition: 'border-color 0.2s',
              }}
              onFocus={(e) => e.target.style.borderColor = 'var(--accent-1)'}
              onBlur={(e) => e.target.style.borderColor = 'var(--border)'}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--foreground)', marginBottom: 6 }}>Description (optional)</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What kind of documents belong here?"
              rows={3}
              style={{
                width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--muted)',
                fontSize: 14, outline: 'none', transition: 'border-color 0.2s', resize: 'none', fontFamily: 'inherit'
              }}
              onFocus={(e) => e.target.style.borderColor = 'var(--accent-1)'}
              onBlur={(e) => e.target.style.borderColor = 'var(--border)'}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--foreground)', marginBottom: 6 }}>Color</label>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {['#ef4444', '#f97316', '#f59e0b', '#10b981', '#3b82f6', '#6366f1', '#8b5cf6', '#ec4899', '#64748b'].map(c => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  style={{
                    width: 28, height: 28, borderRadius: '50%', background: c, border: 'none', cursor: 'pointer',
                    outline: color === c ? '2px solid var(--foreground)' : '2px solid transparent', outlineOffset: 2,
                    transition: 'all 0.1s'
                  }}
                  aria-label={`Select color ${c}`}
                />
              ))}
            </div>
          </div>
        </div>
        
        <div style={{ padding: '16px 24px', background: 'var(--muted)', display: 'flex', justifyContent: 'flex-end', gap: 10, borderTop: '1px solid var(--border)' }}>
          <button
            onClick={onClose}
            style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid var(--border)', background: 'transparent', color: 'var(--foreground)', fontSize: 14, fontWeight: 500, cursor: 'pointer' }}
          >
            Cancel
          </button>
          <button
            disabled={!name.trim()}
            onClick={handleSave}
            style={{ padding: '8px 16px', borderRadius: 8, border: 'none', background: 'var(--accent-1)', color: 'white', fontSize: 14, fontWeight: 500, cursor: name.trim() ? 'pointer' : 'not-allowed', opacity: name.trim() ? 1 : 0.6 }}
          >
            {isEdit ? 'Save Changes' : 'Create'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function CollectionsPage() {
  const [searchQ, setSearchQ] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCollection, setEditingCollection] = useState<CollectionResponse | null>(null);

  const queryClient = useQueryClient();

  const { data: collections = [], isLoading } = useQuery({
    queryKey: ['collections'],
    queryFn: collectionsApi.getAll,
  });

  const createMutation = useMutation({
    mutationFn: (data: CollectionCreate) => collectionsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['collections'] });
      setIsModalOpen(false);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string, data: CollectionUpdate }) => collectionsApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['collections'] });
      setEditingCollection(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => collectionsApi.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['collections'] }),
  });

  const filtered = collections.filter((c) =>
    !searchQ || c.name.toLowerCase().includes(searchQ.toLowerCase()) || (c.description && c.description.toLowerCase().includes(searchQ.toLowerCase()))
  );

  return (
    <div style={{ height: '100%', overflowY: 'auto' }}>
      <div style={{ maxWidth: 1080, margin: '0 auto', padding: '48px 24px' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 32 }}>
          <div>
            <h1 style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.025em', margin: '0 0 6px' }}>
              Collections
            </h1>
            <p style={{ fontSize: 15, color: 'var(--foreground-muted)', margin: 0 }}>
              Organize your knowledge base into scoped workspaces
            </p>
          </div>
          <button
            onClick={() => setIsModalOpen(true)}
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
            <Plus size={16} /> New Collection
          </button>
        </div>

        {/* Search bar */}
        <div style={{ marginBottom: 24 }}>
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
            }}
          >
            <Search size={16} color="var(--foreground-muted)" />
            <input
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              placeholder="Search collections..."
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
        </div>

        {/* Collections grid */}
        {isLoading ? (
          <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--foreground-muted)' }}>
            <Loader2 size={24} style={{ animation: 'spin 1s linear infinite', margin: '0 auto 12px' }} />
            <p style={{ fontSize: 14, margin: 0 }}>Loading collections...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '80px 0' }}>
            <Library size={32} color="var(--foreground-subtle)" style={{ margin: '0 auto 16px' }} />
            <p style={{ fontSize: 16, fontWeight: 500, margin: '0 0 8px' }}>No collections found</p>
            <p style={{ fontSize: 14, color: 'var(--foreground-muted)', margin: '0 0 24px' }}>
              {searchQ ? 'Try a different search term.' : 'Create your first collection to start organizing.'}
            </p>
            {!searchQ && (
              <button onClick={() => setIsModalOpen(true)} style={{ padding: '10px 24px', borderRadius: 10, border: 'none', background: 'var(--accent-1)', color: 'white', fontSize: 14, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
                Create Collection
              </button>
            )}
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
            {filtered.map((c) => (
              <CollectionCard
                key={c.id}
                collection={c}
                onEdit={(coll) => setEditingCollection(coll)}
                onDelete={(id) => { if (window.confirm('Are you sure you want to delete this collection? Documents inside will not be deleted.')) deleteMutation.mutate(id) }}
              />
            ))}
          </div>
        )}
      </div>

      {(isModalOpen || editingCollection) && (
        <CollectionModal
          collection={editingCollection}
          onClose={() => { setIsModalOpen(false); setEditingCollection(null); }}
          onSave={(data) => {
            if (editingCollection) {
              updateMutation.mutate({ id: editingCollection.id, data });
            } else {
              createMutation.mutate(data as CollectionCreate);
            }
          }}
        />
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
    </div>
  );
}
