import { useState, useRef, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Plus, MessageSquare, RefreshCw, AlertTriangle, PanelLeftClose, PanelLeftOpen, Trash2, Edit2, Check, X } from 'lucide-react';
import ChatMessage from '@/components/ChatMessage';
import ChatComposer from '@/components/ChatComposer';
import DocumentPanel from '@/components/DocumentPanel';
import ResizablePanel from '@/components/ResizablePanel';
import UploadModal from '@/components/UploadModal';
import DocumentViewerModal from '@/components/DocumentViewerModal';
import { chatApi } from '@/services/api';
import type { Message, Citation, ChatSession } from '@/types';

// ─── Sidebar — conversation history ──────────────────────────────────────────

function ChatSidebar({
  sessions,
  activeChatId,
  onSelect,
  onNew,
  onDelete,
  onRename,
  isCollapsed,
  onToggleCollapse,
}: {
  sessions: ChatSession[];
  activeChatId?: string;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  onRename: (id: string, newTitle: string) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');

  if (isCollapsed) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          height: '100%',
          borderRight: '1px solid var(--border)',
          background: 'var(--background)',
          padding: '12px 6px',
        }}
      >
        <button
          onClick={onToggleCollapse}
          title="Expand sidebar"
          aria-label="Expand sidebar"
          style={collapsedIconBtnStyle}
        >
          <PanelLeftOpen size={18} color="var(--foreground-muted)" />
        </button>

        <button
          onClick={onNew}
          title="New conversation"
          aria-label="New conversation"
          style={{ ...collapsedIconBtnStyle, marginTop: 12 }}
        >
          <Plus size={18} color="var(--accent-1)" />
        </button>
      </div>
    );
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        borderRight: '1px solid var(--border)',
        background: 'var(--background)',
      }}
    >
      {/* Header with collapse button */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '14px 16px 10px',
        }}
      >
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--foreground-muted)', letterSpacing: '-0.01em' }}>
          Conversations
        </span>
        <button
          onClick={onToggleCollapse}
          title="Collapse sidebar"
          aria-label="Collapse sidebar"
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: 4,
            borderRadius: 6,
            display: 'flex',
            alignItems: 'center',
            color: 'var(--foreground-muted)',
          }}
        >
          <PanelLeftClose size={18} />
        </button>
      </div>

      {/* New chat button */}
      <div style={{ padding: '4px 12px 12px' }}>
        <button
          onClick={onNew}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            width: '100%',
            padding: '9px 12px',
            borderRadius: 8,
            border: '1px solid var(--border)',
            background: 'var(--surface-elevated)',
            cursor: 'pointer',
            fontSize: 13,
            fontWeight: 500,
            color: 'var(--foreground)',
            fontFamily: 'inherit',
            transition: 'all 0.15s',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--muted)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'var(--surface-elevated)'; }}
        >
          <Plus size={16} color="var(--accent-1)" />
          New conversation
        </button>
      </div>

      {/* History list */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '0 8px 12px' }}>
        {sessions.length === 0 ? (
          <div style={{ padding: '24px 12px', textAlign: 'center' }}>
            <MessageSquare size={20} color="var(--foreground-subtle)" style={{ margin: '0 auto 8px' }} />
            <p style={{ fontSize: 12, color: 'var(--foreground-subtle)', margin: 0 }}>
              No conversations yet
            </p>
          </div>
        ) : (
          sessions.map((s) => {
            const isActive = s.id === activeChatId;
            const isEditing = editingId === s.id;

            return (
              <div
                key={s.id}
                onClick={() => !isEditing && onSelect(s.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 6,
                  padding: '8px 10px',
                  borderRadius: 8,
                  background: isActive ? 'var(--accent-4)' : 'transparent',
                  border: `1px solid ${isActive ? 'var(--accent-3)' : 'transparent'}`,
                  cursor: isEditing ? 'default' : 'pointer',
                  transition: 'all 0.12s',
                  marginBottom: 2,
                  position: 'relative',
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  {isEditing ? (
                    <input
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          if (editTitle.trim()) onRename(s.id, editTitle.trim());
                          setEditingId(null);
                        } else if (e.key === 'Escape') {
                          setEditingId(null);
                        }
                      }}
                      autoFocus
                      style={{
                        width: '100%',
                        fontSize: 13,
                        padding: '2px 4px',
                        borderRadius: 4,
                        border: '1px solid var(--accent-1)',
                        outline: 'none',
                        background: 'var(--background)',
                        color: 'var(--foreground)',
                        fontFamily: 'inherit',
                      }}
                    />
                  ) : (
                    <>
                      <p
                        style={{
                          fontSize: 13,
                          fontWeight: isActive ? 600 : 400,
                          color: isActive ? 'var(--accent-1)' : 'var(--foreground)',
                          margin: '0 0 2px',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {s.title || 'Conversation'}
                      </p>
                      <p style={{ fontSize: 10, color: 'var(--foreground-subtle)', margin: 0 }}>
                        {new Date(s.updated_at).toLocaleDateString()}
                      </p>
                    </>
                  )}
                </div>

                {!isEditing ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingId(s.id);
                        setEditTitle(s.title || '');
                      }}
                      title="Rename conversation"
                      style={{
                        border: 'none',
                        background: 'none',
                        cursor: 'pointer',
                        padding: 3,
                        borderRadius: 4,
                        color: 'var(--foreground-muted)',
                        display: 'flex',
                      }}
                    >
                      <Edit2 size={12} />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(s.id);
                      }}
                      title="Delete conversation"
                      style={{
                        border: 'none',
                        background: 'none',
                        cursor: 'pointer',
                        padding: 3,
                        borderRadius: 4,
                        color: 'var(--foreground-muted)',
                        display: 'flex',
                      }}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (editTitle.trim()) onRename(s.id, editTitle.trim());
                        setEditingId(null);
                      }}
                      title="Save title"
                      style={{
                        border: 'none',
                        background: 'none',
                        cursor: 'pointer',
                        padding: 3,
                        color: 'var(--accent-1)',
                        display: 'flex',
                      }}
                    >
                      <Check size={12} />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingId(null);
                      }}
                      title="Cancel"
                      style={{
                        border: 'none',
                        background: 'none',
                        cursor: 'pointer',
                        padding: 3,
                        color: 'var(--foreground-subtle)',
                        display: 'flex',
                      }}
                    >
                      <X size={12} />
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

const collapsedIconBtnStyle: React.CSSProperties = {
  width: 36,
  height: 36,
  borderRadius: 8,
  border: 'none',
  background: 'transparent',
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: 'var(--foreground-muted)',
  transition: 'all 0.15s',
};

// ─── AI Status Bar ─────────────────────────────────────────────────────────────

function AIStatusBar({ status }: { status: 'searching' | 'preparing' | 'streaming' | 'complete' | 'failed' | 'stopped' }) {
  const label =
    status === 'searching'
      ? 'Searching knowledge base...'
      : status === 'preparing'
      ? 'Synthesizing response & citations...'
      : 'Generating answer...';

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '8px 12px',
        borderRadius: 8,
        background: 'var(--accent-4)',
        border: '1px solid var(--accent-3)',
        color: 'var(--accent-1)',
        fontSize: 12,
        fontWeight: 500,
        width: 'fit-content',
      }}
    >
      <RefreshCw size={12} style={{ animation: 'spin 1s linear infinite' }} />
      <span>{label}</span>
    </div>
  );
}

// ─── Empty Chat View ───────────────────────────────────────────────────────────

function EmptyChat() {
  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: '0 24px',
        color: 'var(--foreground-muted)',
      }}
    >
      <div
        style={{
          width: 48,
          height: 48,
          borderRadius: 14,
          background: 'var(--accent-4)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 16,
        }}
      >
        <MessageSquare size={24} color="var(--accent-1)" />
      </div>
      <h2 style={{ fontSize: 18, fontWeight: 600, color: 'var(--foreground)', margin: '0 0 6px' }}>
        AI Knowledge Assistant
      </h2>
      <p style={{ fontSize: 14, color: 'var(--foreground-muted)', maxWidth: 400, margin: 0 }}>
        Ask any question based on your uploaded documents. Answers include verifiable inline citations.
      </p>
    </div>
  );
}

// ─── Main Chat Page Component ──────────────────────────────────────────────────

export default function ChatPage() {
  const { id: routeChatId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();

  const [activeChatId, setActiveChatId] = useState<string | undefined>(routeChatId);
  const [messages, setMessages] = useState<Message[]>([]);
  const [aiStatus, setAIStatus] = useState<'idle' | 'searching' | 'preparing' | 'streaming' | 'complete' | 'failed' | 'stopped'>('idle');
  
  // Document panel state
  const [showDocPanel, setShowDocPanel] = useState(false);
  const [openDocuments, setOpenDocuments] = useState<Array<{ citation: Citation }>>([]);
  const [activeDocIdx, setActiveDocIdx] = useState(0);

  // Upload modal state
  const [showUploadModal, setShowUploadModal] = useState(false);

  // Sidebar collapse & resize state
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(260);
  const [isDraggingSidebar, setIsDraggingSidebar] = useState(false);

  // Mobile detection
  const [isMobile, setIsMobile] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const statusTimer1Ref = useRef<ReturnType<typeof setTimeout> | null>(null);
  const statusTimer2Ref = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Synchronize route param with activeChatId
  useEffect(() => {
    if (routeChatId && routeChatId !== activeChatId) {
      setActiveChatId(routeChatId);
    }
  }, [routeChatId, activeChatId]);

  // Load chat sessions history
  const { data: historyData, refetch: refetchHistory } = useQuery({
    queryKey: ['chatHistory'],
    queryFn: () => chatApi.getHistory(50, 0),
  });

  const sessions = historyData?.sessions ?? [];

  // Load messages when activeChatId changes
  const { data: chatDetails } = useQuery({
    queryKey: ['chatMessages', activeChatId],
    queryFn: () => (activeChatId ? chatApi.getMessages(activeChatId) : null),
    enabled: !!activeChatId,
  });

  useEffect(() => {
    if (chatDetails?.messages) {
      setMessages(chatDetails.messages);
    }
  }, [chatDetails]);

  // Auto-scroll messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, aiStatus]);

  // Handle passed initial query from navigate state
  const hasTriggeredInitialQuery = useRef(false);
  useEffect(() => {
    const state = location.state as { initialQuery?: string } | null;
    if (state?.initialQuery && !hasTriggeredInitialQuery.current) {
      hasTriggeredInitialQuery.current = true;
      handleSend(state.initialQuery);
      // Clear state
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  const handleSidebarMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDraggingSidebar(true);
    const startX = e.clientX;
    const startWidth = sidebarWidth;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const delta = moveEvent.clientX - startX;
      const newWidth = Math.min(420, Math.max(180, startWidth + delta));
      setSidebarWidth(newWidth);
    };

    const handleMouseUp = () => {
      setIsDraggingSidebar(false);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  const clearStatusTimers = () => {
    if (statusTimer1Ref.current) clearTimeout(statusTimer1Ref.current);
    if (statusTimer2Ref.current) clearTimeout(statusTimer2Ref.current);
  };

  const deleteChatMutation = useMutation({
    mutationFn: (id: string) => chatApi.deleteSession(id),
    onSuccess: (_, id) => {
      refetchHistory();
      if (activeChatId === id) {
        handleNewChat();
      }
    },
  });

  const renameChatMutation = useMutation({
    mutationFn: ({ id, title }: { id: string; title: string }) => chatApi.renameSession(id, title),
    onSuccess: () => refetchHistory(),
  });

  // Chat message mutation
  const sendMutation = useMutation({
    mutationFn: ({ query, chatId, collectionId, tags }: { query: string; chatId?: string; collectionId?: string; tags?: string[] }) => {
      setAIStatus('searching');
      statusTimer1Ref.current = setTimeout(() => {
        setAIStatus('preparing');
      }, 1200);

      // Optimistically add user message
      const userMsg: Message = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: query,
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, userMsg]);

      return chatApi.sendMessage(query, chatId, collectionId, tags);
    },
    onSuccess: (data) => {
      clearStatusTimers();
      setAIStatus('streaming');
      const aiMsg: Message = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: data.answer,
        citations: data.citations,
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, aiMsg]);
      setActiveChatId(data.chat_id);
      navigate(`/chat/${data.chat_id}`, { replace: true });
      setAIStatus('complete');
      refetchHistory();
    },
    onError: () => {
      clearStatusTimers();
      setAIStatus('failed');
    },
  });

  const handleSend = useCallback(
    (text: string, collectionId?: string, tags?: string[]) => {
      sendMutation.mutate({ query: text, chatId: activeChatId, collectionId, tags });
    },
    [activeChatId, sendMutation],
  );

  const handleCitationClick = (citation: Citation) => {
    // Check if exact citation or chunk/page already exists
    const existingIdx = openDocuments.findIndex(
      (d) =>
        d.citation.chunk_id && citation.chunk_id
          ? d.citation.chunk_id === citation.chunk_id
          : d.citation.document_id === citation.document_id &&
            d.citation.page_number === citation.page_number &&
            d.citation.citation_number === citation.citation_number,
    );
    if (existingIdx !== -1) {
      setActiveDocIdx(existingIdx);
    } else {
      setOpenDocuments([...openDocuments, { citation }]);
      setActiveDocIdx(openDocuments.length);
    }
    setShowDocPanel(true);
  };

  const handleCloseDoc = (idx: number) => {
    const next = openDocuments.filter((_, i) => i !== idx);
    setOpenDocuments(next);
    if (next.length === 0) setShowDocPanel(false);
    else setActiveDocIdx(Math.min(idx, next.length - 1));
  };

  const handleNewChat = () => {
    setActiveChatId(undefined);
    setMessages([]);
    setAIStatus('idle');
    setShowDocPanel(false);
    setOpenDocuments([]);
    navigate('/chat', { replace: true });
  };

  const handleSelectSession = (id: string) => {
    setActiveChatId(id);
    setMessages([]);
    setShowDocPanel(false);
    setOpenDocuments([]);
    navigate(`/chat/${id}`, { replace: true });
  };

  const isLoading = aiStatus === 'searching' || aiStatus === 'preparing' || aiStatus === 'streaming';
  const hasMsgs = messages.length > 0;

  // Chat workspace
  const chatWorkspace = (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Messages */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '24px 24px 16px',
        }}
      >
        {!hasMsgs ? (
          <EmptyChat />
        ) : (
          <div style={{ maxWidth: 680, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 }}>
            {messages.map((msg, i) => (
              <ChatMessage
                key={msg.id}
                message={msg}
                isStreaming={isLoading && i === messages.length - 1 && msg.role === 'assistant'}
                onCitationClick={handleCitationClick}
              />
            ))}

            {/* AI status indicator */}
            {isLoading && aiStatus !== 'streaming' && (
              <AIStatusBar status={aiStatus} />
            )}

            {/* Failed state */}
            {aiStatus === 'failed' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 0', color: 'var(--destructive)' }}>
                <AlertTriangle size={16} />
                <span style={{ fontSize: 13 }}>Unable to complete the response.</span>
                <button
                  onClick={() => {
                    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
                    if (lastUser) handleSend(lastUser.content);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: 13,
                    color: 'var(--accent-2)',
                    fontFamily: 'inherit',
                  }}
                >
                  <RefreshCw size={13} /> Try again
                </button>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Composer */}
      <ChatComposer
        onSend={handleSend}
        onAttach={() => setShowUploadModal(true)}
        isLoading={isLoading}
        onStop={() => setAIStatus('stopped')}
      />
    </div>
  );

  return (
    <div style={{ 
      height: '100%', 
      display: 'flex', 
      overflow: 'hidden',
      opacity: 1,
      transition: 'opacity 0.6s ease-out'
    }}>
      {/* Sidebar */}
      <div
        style={{
          width: isSidebarCollapsed ? 60 : sidebarWidth,
          flexShrink: 0,
          display: isMobile ? 'none' : 'flex',
          flexDirection: 'column',
          position: 'relative',
          transition: isDraggingSidebar ? 'none' : 'width 0.2s ease-out',
        }}
      >
        <ChatSidebar
          sessions={sessions}
          activeChatId={activeChatId}
          onSelect={handleSelectSession}
          onNew={handleNewChat}
          onDelete={(id) => deleteChatMutation.mutate(id)}
          onRename={(id, title) => renameChatMutation.mutate({ id, title })}
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
        />
        {!isSidebarCollapsed && (
          <div
            onMouseDown={handleSidebarMouseDown}
            title="Drag to resize sidebar"
            style={{
              position: 'absolute',
              top: 0,
              right: -3,
              bottom: 0,
              width: 6,
              cursor: 'col-resize',
              background: isDraggingSidebar ? 'var(--accent-1)' : 'transparent',
              zIndex: 20,
              transition: isDraggingSidebar ? 'none' : 'background 0.15s',
            }}
            onMouseEnter={(e) => { if (!isDraggingSidebar) e.currentTarget.style.background = 'var(--accent-3)'; }}
            onMouseLeave={(e) => { if (!isDraggingSidebar) e.currentTarget.style.background = 'transparent'; }}
          />
        )}
      </div>

      {/* Main area — with optional document panel */}
      <div style={{ flex: 1, overflow: 'hidden' }}>
        {showDocPanel && !isMobile ? (
          <ResizablePanel
            left={chatWorkspace}
            right={
              <DocumentPanel
                openDocuments={openDocuments}
                activeIdx={activeDocIdx}
                onTabClick={setActiveDocIdx}
                onClose={handleCloseDoc}
              />
            }
            defaultSplit={0.6}
            storageKey="chat-doc-split"
          />
        ) : (
          chatWorkspace
        )}
      </div>

      {showUploadModal && (
        <UploadModal onClose={() => setShowUploadModal(false)} />
      )}

      {/* Mobile Document Viewer Modal */}
      {showDocPanel && isMobile && openDocuments[activeDocIdx] && (
        <DocumentViewerModal
          documentId={openDocuments[activeDocIdx].citation.document_id}
          targetChunkId={openDocuments[activeDocIdx].citation.chunk_id}
          targetPageNumber={openDocuments[activeDocIdx].citation.page_number}
          onClose={() => setShowDocPanel(false)}
        />
      )}
    </div>
  );
}
