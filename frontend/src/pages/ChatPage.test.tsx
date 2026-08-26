import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import ChatPage from './ChatPage';
import { chatApi } from '@/services/api';

vi.mock('@/services/api', () => ({
  chatApi: {
    getSessions: vi.fn(),
    getSession: vi.fn(),
    sendMessage: vi.fn(),
  },
}));

// We need a dummy matchMedia mock since ResizablePanel might trigger some layout hooks
beforeEach(() => {
  vi.clearAllMocks();
  // Set up mock window properties
  window.HTMLElement.prototype.scrollIntoView = vi.fn();
});

function renderWithProviders(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { 
      queries: { retry: false },
      mutations: { networkMode: 'always' }
    },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>{ui}</BrowserRouter>
    </QueryClientProvider>
  );
}

describe('ChatPage Integration', () => {
  it('renders a new chat session by default', async () => {
    (chatApi.getSessions as any).mockResolvedValue({ sessions: [], total: 0 });
    
    renderWithProviders(<ChatPage />);
    
    // Should display the welcome message from the UI
    await waitFor(() => {
      expect(screen.getByText('What would you like to know?')).toBeInTheDocument();
      expect(screen.getByPlaceholderText(/Ask anything about your company/i)).toBeInTheDocument();
    });
  });

  it('can send a new message and display the AI response', async () => {
    (chatApi.getSessions as any).mockResolvedValue({ sessions: [], total: 0 });
    
    // When sendMessage is called, we can simulate returning an async iterable (or we can just mock a standard promise if we are mocking the stream parsing)
    // The actual component uses the fetch API directly for streaming via chatApi.sendMessage
    // For this test, we'll just mock the happy path returning a mocked Response object that resolves cleanly.
    
    (chatApi.sendMessage as any).mockResolvedValue({
      answer: 'Hello World',
      citations: [],
      chat_id: 'chat-2'
    });

    renderWithProviders(<ChatPage />);
    
    const input = screen.getByPlaceholderText(/Ask anything about your company/i);
    const sendButton = screen.getByRole('button', { name: /Send message/i });

    const user = userEvent.setup();
    await user.type(input, 'Test query');
    await user.click(sendButton);
    
    // The user's query should appear
    expect(screen.getByText('Test query')).toBeInTheDocument();
    
    // The AI response should appear
    await waitFor(() => {
      expect(screen.getByText('Hello World')).toBeInTheDocument();
    });
  });
});
