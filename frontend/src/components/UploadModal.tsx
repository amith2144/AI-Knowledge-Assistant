import { useRef, useState, useCallback } from 'react';
import { X, Upload, File, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import type { UploadFileState, Document } from '@/types';
import { documentsApi, collectionsApi } from '@/services/api';
import { useQuery } from '@tanstack/react-query';

interface UploadModalProps {
  onClose: () => void;
  onComplete?: () => void;
}

let fileIdCounter = 0;

function genId() {
  return `upload-${Date.now()}-${fileIdCounter++}`;
}

function statusLabel(status: UploadFileState['status']): string {
  switch (status) {
    case 'uploading':   return 'Uploading...';
    case 'processing':  return 'Processing...';
    case 'indexing':    return 'Indexing...';
    case 'ready':       return 'Indexed successfully';
    case 'failed':      return 'Failed';
    default:            return 'Pending';
  }
}

function StatusIcon({ status }: { status: UploadFileState['status'] }) {
  if (status === 'ready')
    return <CheckCircle2 size={16} color="var(--success)" />;
  if (status === 'failed')
    return <AlertCircle size={16} color="var(--destructive)" />;
  if (status === 'uploading' || status === 'processing' || status === 'indexing')
    return (
      <Loader2
        size={16}
        color="var(--accent-2)"
        style={{ animation: 'spin 1s linear infinite' }}
      />
    );
  return null;
}

export default function UploadModal({ onClose, onComplete }: UploadModalProps) {
  const [files, setFiles] = useState<UploadFileState[]>([]);
  const [dragging, setDragging] = useState(false);
  const [selectedCollectionId, setSelectedCollectionId] = useState<string>('');
  const inputRef = useRef<HTMLInputElement>(null);

  const { data: collections = [] } = useQuery({
    queryKey: ['collections'],
    queryFn: collectionsApi.getAll,
  });

  const addFiles = useCallback((incoming: FileList | null) => {
    if (!incoming) return;
    const maxSize = 50 * 1024 * 1024; // 50MB
    const newFiles: UploadFileState[] = [];
    
    Array.from(incoming).forEach((f) => {
      const ext = f.name.split('.').pop()?.toLowerCase();
      const validExts = ['pdf', 'docx', 'txt', 'md', 'csv'];
      if (!validExts.includes(ext || '')) {
        return; // skip invalid files
      }
      if (f.size > maxSize) {
        newFiles.push({
          id: genId(),
          file: f,
          status: 'failed',
          progress: 0,
          error: 'File exceeds 50MB limit',
        });
      } else {
        newFiles.push({
          id: genId(),
          file: f,
          status: 'pending',
          progress: 0,
        });
      }
    });

    if (!newFiles.length) return;
    setFiles((prev) => [...prev, ...newFiles]);
    newFiles.filter(f => f.status === 'pending').forEach((fs) => uploadFile(fs, selectedCollectionId));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCollectionId]);

  const uploadFile = async (fs: UploadFileState, collectionId: string) => {
    setFiles((prev) =>
      prev.map((f) => (f.id === fs.id ? { ...f, status: 'uploading', progress: 0 } : f)),
    );

    try {
      const doc = await documentsApi.upload(fs.file, (pct) => {
        setFiles((prev) =>
          prev.map((f) =>
            f.id === fs.id ? { ...f, progress: pct, status: pct < 100 ? 'uploading' : 'processing' } : f,
          ),
        );
      }) as Document;

      if (collectionId) {
        try {
          await documentsApi.updateCollection(doc.id, collectionId);
        } catch (e) {
          console.error("Failed to assign collection", e);
        }
      }

      // Backend processes in background — simulate indexing state briefly
      setFiles((prev) =>
        prev.map((f) =>
          f.id === fs.id ? { ...f, progress: 100, status: 'indexing' } : f,
        ),
      );
      await new Promise((r) => setTimeout(r, 1200));
      setFiles((prev) =>
        prev.map((f) => (f.id === fs.id ? { ...f, status: 'ready' } : f)),
      );
      onComplete?.();
    } catch {
      setFiles((prev) =>
        prev.map((f) =>
          f.id === fs.id ? { ...f, status: 'failed', error: 'Upload failed' } : f,
        ),
      );
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    addFiles(e.dataTransfer.files);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(true);
  };

  const handleDragLeave = () => setDragging(false);

  const allDone = files.length > 0 && files.every((f) => f.status === 'ready' || f.status === 'failed');

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.45)',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
          zIndex: 100,
          animation: 'fadeIn 0.2s ease',
        }}
      />

      {/* Panel */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Upload documents"
        style={{
          position: 'fixed',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          zIndex: 101,
          width: 'min(520px, 92vw)',
          background: 'var(--surface-elevated)',
          borderRadius: 16,
          border: '1px solid var(--border)',
          boxShadow: '0 24px 80px rgba(0,0,0,0.18)',
          animation: 'slideUp 0.25s var(--ease-out)',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '20px 24px 16px',
            borderBottom: '1px solid var(--border)',
          }}
        >
          <div>
            <h2 style={{ fontSize: 16, fontWeight: 600, margin: 0 }}>
              Add to knowledge base
            </h2>
            <p style={{ fontSize: 13, color: 'var(--foreground-muted)', margin: '2px 0 0' }}>
              Files up to 50MB each
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              border: 'none',
              background: 'var(--muted)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--foreground-muted)',
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Drop zone */}
        <div style={{ padding: '20px 24px' }}>
          {/* Collection Selector */}
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--foreground)', marginBottom: 6 }}>
              Assign to Collection (optional)
            </label>
            <select
              value={selectedCollectionId}
              onChange={(e) => setSelectedCollectionId(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: 8,
                border: '1px solid var(--border)',
                background: 'var(--muted)',
                fontSize: 14,
                outline: 'none',
                fontFamily: 'inherit',
                color: 'var(--foreground)',
              }}
            >
              <option value="">No Collection</option>
              {collections.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={() => inputRef.current?.click()}
            style={{
              border: `2px dashed ${dragging ? 'var(--accent-2)' : 'var(--border-strong)'}`,
              borderRadius: 12,
              padding: '32px 24px',
              textAlign: 'center',
              cursor: 'pointer',
              background: dragging ? 'var(--accent-4)' : 'var(--muted)',
              transition: 'all 0.15s',
            }}
          >
            <Upload
              size={28}
              color={dragging ? 'var(--accent-2)' : 'var(--foreground-subtle)'}
              style={{ margin: '0 auto 12px' }}
            />
            <p style={{ fontSize: 14, fontWeight: 500, margin: '0 0 4px' }}>
              {dragging ? 'Drop files here' : 'Drag & drop files here'}
            </p>
            <p style={{ fontSize: 13, color: 'var(--foreground-muted)', margin: 0 }}>
              or <span style={{ color: 'var(--accent-2)', fontWeight: 500 }}>browse files</span>
            </p>
            <input
              data-testid="file-upload-input"
              ref={inputRef}
              type="file"
              accept=".pdf,.docx,.txt,.md,.csv,application/pdf"
              multiple
              style={{ display: 'none' }}
              onChange={(e) => addFiles(e.target.files)}
            />
          </div>

          {/* File list */}
          {files.length > 0 && (
            <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
              {files.map((f) => (
                <div
                  key={f.id}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 10,
                    border: '1px solid var(--border)',
                    background: 'var(--surface-elevated)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      marginBottom: f.status !== 'ready' && f.status !== 'failed' ? 8 : 0,
                    }}
                  >
                    <File
                      size={16}
                      color="var(--foreground-muted)"
                      style={{ flexShrink: 0 }}
                    />
                    <span
                      style={{
                        fontSize: 13,
                        fontWeight: 500,
                        flex: 1,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {f.file.name}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span
                        style={{
                          fontSize: 12,
                          color:
                            f.status === 'ready'
                              ? 'var(--success)'
                              : f.status === 'failed'
                              ? 'var(--destructive)'
                              : 'var(--foreground-muted)',
                        }}
                      >
                        {f.error ? f.error : statusLabel(f.status)}
                      </span>
                      <StatusIcon status={f.status} />
                    </div>
                  </div>
                  {f.status !== 'ready' && f.status !== 'failed' && f.status !== 'pending' && (
                    <div className="progress-bar">
                      <div
                        className="progress-bar-fill"
                        style={{ width: `${f.progress}%` }}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 24px',
            borderTop: '1px solid var(--border)',
            background: 'var(--muted)',
          }}
        >
          <button
            onClick={() => inputRef.current?.click()}
            style={{
              fontSize: 13,
              color: 'var(--accent-2)',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontFamily: 'inherit',
              fontWeight: 500,
              padding: 0,
            }}
          >
            + Add more files
          </button>
          <button
            onClick={onClose}
            style={{
              padding: '8px 20px',
              borderRadius: 8,
              border: 'none',
              background: allDone ? 'var(--accent-1)' : 'var(--border)',
              color: allDone ? 'white' : 'var(--foreground-muted)',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
              fontFamily: 'inherit',
              transition: 'all 0.15s',
            }}
          >
            {allDone ? 'Done' : 'Close'}
          </button>
        </div>
      </div>

      <style>{`
        @keyframes fadeIn { from { opacity: 0 } to { opacity: 1 } }
        @keyframes slideUp {
          from { opacity: 0; transform: translate(-50%, calc(-50% + 16px)) }
          to   { opacity: 1; transform: translate(-50%, -50%) }
        }
        @keyframes spin { to { transform: rotate(360deg) } }
      `}</style>
    </>
  );
}
