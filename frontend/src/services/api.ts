import { apiClient } from '@/lib/api-client';
import type {
  DocumentsResponse,
  ChatResponse,
  ChatHistoryResponse,
  SearchResult,
  Message,
  CollectionResponse,
  CollectionCreate,
  CollectionUpdate,
} from '@/types';

// ─── Documents ────────────────────────────────────────────────────────────────

export interface DashboardStats {
  total_documents: number;
  total_size_bytes: number;
  recently_updated: string[];
  queries_this_week: number;
  pinned_documents: number;
}

export const documentsApi = {
  getAll: async (limit = 50, offset = 0): Promise<DocumentsResponse> => {
    // apiClient interceptor already returns response.data
    return await apiClient.get('/documents', { params: { limit, offset } }) as unknown as DocumentsResponse;
  },

  getStats: async (): Promise<DashboardStats> => {
    return await apiClient.get('/documents/stats') as unknown as DashboardStats;
  },

  upload: async (
    file: File,
    onProgress?: (pct: number) => void,
  ): Promise<unknown> => {
    const form = new FormData();
    form.append('file', file);
    return await apiClient.post('/documents/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (e) => {
        if (onProgress && e.total) {
          onProgress(Math.round((e.loaded / e.total) * 100));
        }
      },
    });
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/documents/${id}`);
  },

  togglePin: async (id: string, is_pinned: boolean): Promise<unknown> => {
    return await apiClient.patch(`/documents/${id}/pin`, { is_pinned });
  },

  updateCollection: async (id: string, collection_id: string | null): Promise<unknown> => {
    return await apiClient.patch(`/documents/${id}/collection`, { collection_id });
  },

  updateTags: async (id: string, tags: string[]): Promise<unknown> => {
    return await apiClient.patch(`/documents/${id}/tags`, { tags });
  },

  retry: async (id: string): Promise<unknown> => {
    return await apiClient.post(`/documents/${id}/retry`);
  },

  getDownloadUrl: (id: string): string => {
    const base = apiClient.defaults.baseURL || 'http://localhost:8000';
    return `${base}/documents/${id}/download`;
  },

  getTags: async (): Promise<string[]> => {
    return await apiClient.get('/documents/tags') as unknown as string[];
  },

  getChunks: async (id: string): Promise<{
    document_id: string;
    filename: string;
    status: string;
    is_pinned: boolean;
    upload_date: string;
    chunks: Array<{ id: string; page_number: number; chunk_index: number; content: string }>;
  }> => {
    return (await apiClient.get(`/documents/${id}/chunks`)) as unknown as {
      document_id: string;
      filename: string;
      status: string;
      is_pinned: boolean;
      upload_date: string;
      chunks: Array<{ id: string; page_number: number; chunk_index: number; content: string }>;
    };
  },
};

// ─── Chat ─────────────────────────────────────────────────────────────────────

export const chatApi = {
  sendMessage: async (
    query: string,
    chatId?: string,
    collectionId?: string | null,
    tags?: string[],
  ): Promise<ChatResponse> => {
    return await apiClient.post('/chat', {
      query,
      chat_id: chatId ?? null,
      collection_id: collectionId ?? null,
      tags: tags ?? null,
    }) as unknown as ChatResponse;
  },

  getHistory: async (limit = 50, offset = 0): Promise<ChatHistoryResponse> => {
    return await apiClient.get('/chat/history', {
      params: { limit, offset },
    }) as unknown as ChatHistoryResponse;
  },

  getMessages: async (chatId: string): Promise<{ messages: Message[] }> => {
    return await apiClient.get(`/chat/${chatId}`) as unknown as { messages: Message[] };
  },

  deleteSession: async (chatId: string): Promise<void> => {
    await apiClient.delete(`/chat/${chatId}`);
  },

  renameSession: async (chatId: string, title: string): Promise<{ id: string; title: string }> => {
    return await apiClient.patch(`/chat/${chatId}/title`, { title }) as unknown as { id: string; title: string };
  },
};

// ─── Search ───────────────────────────────────────────────────────────────────

export const searchApi = {
  query: async (q: string, collectionId?: string | null, tags?: string[]): Promise<SearchResult[]> => {
    const params = new URLSearchParams();
    params.append('q', q);
    if (collectionId) params.append('collection_id', collectionId);
    if (tags && tags.length > 0) {
      tags.forEach(t => params.append('tags', t));
    }
    return (await apiClient.get('/search', { params })) as unknown as SearchResult[];
  },
};

// ─── Collections ──────────────────────────────────────────────────────────────

export const collectionsApi = {
  getAll: async (): Promise<CollectionResponse[]> => {
    return await apiClient.get('/collections') as unknown as CollectionResponse[];
  },

  getById: async (id: string): Promise<CollectionResponse> => {
    return await apiClient.get(`/collections/${id}`) as unknown as CollectionResponse;
  },

  create: async (data: CollectionCreate): Promise<CollectionResponse> => {
    return await apiClient.post('/collections', data) as unknown as CollectionResponse;
  },

  update: async (id: string, data: CollectionUpdate): Promise<CollectionResponse> => {
    return await apiClient.patch(`/collections/${id}`, data) as unknown as CollectionResponse;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/collections/${id}`);
  },
};
