import { useRef, useEffect, useState, KeyboardEvent } from 'react';
import { ArrowUp, Paperclip, Square } from 'lucide-react';

interface ChatComposerProps {
  onSend: (text: string) => void;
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
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = `${Math.min(ta.scrollHeight, 200)}px`;
  }, [text]);

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;
    onSend(trimmed);
    setText('');
  };

  const canSend = text.trim().length > 0 && !isLoading;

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
          }}
        >
          <Paperclip size={16} />
        </button>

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
            padding: 0,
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
