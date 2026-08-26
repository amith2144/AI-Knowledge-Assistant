import { useRef, useState, useCallback, useEffect } from 'react';

interface ResizablePanelProps {
  left: React.ReactNode;
  right: React.ReactNode;
  defaultSplit?: number; // 0-1, default 0.6 (60% left)
  minLeft?: number;      // min fraction
  maxLeft?: number;      // max fraction
  storageKey?: string;
}

export default function ResizablePanel({
  left,
  right,
  defaultSplit = 0.6,
  minLeft = 0.25,
  maxLeft = 0.75,
  storageKey = 'panel-split',
}: ResizablePanelProps) {
  const getInitial = () => {
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) return Math.min(maxLeft, Math.max(minLeft, parseFloat(stored)));
    } catch { /* noop */ }
    return defaultSplit;
  };

  const [split, setSplit] = useState(getInitial);
  const [dragging, setDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const persist = useCallback((val: number) => {
    try { localStorage.setItem(storageKey, String(val)); } catch { /* noop */ }
  }, [storageKey]);

  const startDrag = useCallback((e: React.PointerEvent) => {
    e.preventDefault();
    setDragging(true);
    const container = containerRef.current;
    if (!container) return;

    const onMove = (ev: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const newSplit = Math.min(maxLeft, Math.max(minLeft, (ev.clientX - rect.left) / rect.width));
      setSplit(newSplit);
    };

    const onUp = () => {
      setDragging(false);
      setSplit((s) => { persist(s); return s; });
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }, [maxLeft, minLeft, persist]);

  // Keyboard resize
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    const step = 0.05;
    if (e.key === 'ArrowLeft') setSplit((s) => Math.max(minLeft, s - step));
    if (e.key === 'ArrowRight') setSplit((s) => Math.min(maxLeft, s + step));
    if (e.key === 'Enter' || e.key === ' ') setSplit(defaultSplit);
  }, [defaultSplit, maxLeft, minLeft]);

  // Prevent text selection while dragging
  useEffect(() => {
    if (dragging) {
      document.body.style.userSelect = 'none';
      document.body.style.cursor = 'col-resize';
    } else {
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
    }
  }, [dragging]);

  return (
    <div
      ref={containerRef}
      style={{
        display: 'flex',
        height: '100%',
        overflow: 'hidden',
      }}
    >
      {/* Left pane */}
      <div style={{ flex: `0 0 ${split * 100}%`, overflow: 'hidden', minWidth: 0 }}>
        {left}
      </div>

      {/* Divider */}
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize panel"
        aria-valuenow={Math.round(split * 100)}
        aria-valuemin={Math.round(minLeft * 100)}
        aria-valuemax={Math.round(maxLeft * 100)}
        tabIndex={0}
        className={`resize-handle ${dragging ? 'dragging' : ''}`}
        onPointerDown={startDrag}
        onDoubleClick={() => { setSplit(defaultSplit); persist(defaultSplit); }}
        onKeyDown={handleKeyDown}
      />

      {/* Right pane */}
      <div style={{ flex: 1, overflow: 'hidden', minWidth: 0 }}>
        {right}
      </div>
    </div>
  );
}
