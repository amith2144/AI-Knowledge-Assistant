import { apiClient } from '@/lib/api-client';
import type {
  DocumentsResponse,
  ChatResponse,
  ChatHistoryResponse,
  SearchResult,
  Message,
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

  retry: async (id: string): Promise<unknown> => {
    return await apiClient.post(`/documents/${id}/retry`);
  },

  getDownloadUrl: (id: string): string => {
    const base = apiClient.defaults.baseURL || 'http://localhost:8000';
    return `${base}/documents/${id}/download`;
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
  ): Promise<ChatResponse> => {
    return await apiClient.post('/chat', {
      query,
      chat_id: chatId ?? null,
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
  query: async (q: string): Promise<SearchResult[]> => {
    return (await apiClient.get('/search', {
      params: { q },
    })) as unknown as SearchResult[];
  },
};
