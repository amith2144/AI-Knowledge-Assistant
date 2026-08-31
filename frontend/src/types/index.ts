// ─── Documents ────────────────────────────────────────────────────────────────

export interface Document {
  id: string;
  filename: string;
  original_filename: string;
  file_path: string;
  page_count?: number;
  upload_date: string;
  status: DocumentStatus;
  is_pinned?: boolean;
  file_size_bytes?: number;
  file_type?: string | null;
  collection_id?: string | null;
  tags?: string[];
}

export type DocumentStatus =
  | 'pending'
  | 'uploading'
  | 'processing'
  | 'indexing'
  | 'ready'
  | 'failed';

export interface DocumentsResponse {
  documents: Document[];
  total: number;
  limit: number;
  offset: number;
}

// ─── Chat ─────────────────────────────────────────────────────────────────────

export interface ChatSession {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
  message_count?: number;
}

export interface Citation {
  id: string | number;
  citation_number: number;
  document_id: string;
  document_filename: string;
  chunk_id: string;
  chunk_text: string;
  page_number?: number;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citations?: Citation[];
  created_at: string;
}

export interface ChatResponse {
  chat_id: string;
  answer: string;
  citations: Citation[];
}

export interface ChatHistoryResponse {
  sessions: ChatSession[];
  total: number;
}

// ─── Upload ───────────────────────────────────────────────────────────────────

export interface UploadFileState {
  id: string;
  file: File;
  status: DocumentStatus;
  progress: number;
  error?: string;
}

// ─── Search ───────────────────────────────────────────────────────────────────

export interface SearchResult {
  document_id: string;
  document_filename: string;
  chunk_id: string;
  chunk_text: string;
  page_number?: number;
  score: number;
}

// ─── Navigation ───────────────────────────────────────────────────────────────

export type NavPage = 'home' | 'chat' | 'documents' | 'search' | 'pinned' | 'collections';

// ─── Collections ──────────────────────────────────────────────────────────────

export interface CollectionBase {
  name: string;
  description?: string | null;
  color?: string | null;
}

export interface CollectionCreate extends CollectionBase {}

export interface CollectionUpdate {
  name?: string | null;
  description?: string | null;
  color?: string | null;
}

export interface CollectionResponse extends CollectionBase {
  id: string;
  created_at: string;
  document_count: number;
}
