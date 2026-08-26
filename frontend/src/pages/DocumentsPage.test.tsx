import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import DocumentsPage from './DocumentsPage';
import { documentsApi } from '@/services/api';

// We will use vi.spyOn directly instead of vi.mock

// Helper to render with required providers
function renderWithProviders(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false, // Turn off retries for faster tests
      },
      mutations: {
        networkMode: 'always', // Prevent mutations from pausing in jsdom
      }
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>{ui}</BrowserRouter>
    </QueryClientProvider>
  );
}

describe('DocumentsPage Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading state initially', () => {
    vi.spyOn(documentsApi, 'getAll').mockImplementation(() => new Promise(() => {})); // Never resolves
    
    renderWithProviders(<DocumentsPage />);
    
    expect(screen.getByText('Loading documents...')).toBeInTheDocument();
  });

  it('renders empty state when no documents exist', async () => {
    vi.spyOn(documentsApi, 'getAll').mockResolvedValue({ documents: [], total: 0 } as any);
    
    renderWithProviders(<DocumentsPage />);
    
    // Wait for empty state text
    await waitFor(() => {
      expect(screen.getByText('No documents found')).toBeInTheDocument();
    });
  });

  it('renders a list of documents when API resolves', async () => {
    vi.spyOn(documentsApi, 'getAll').mockResolvedValue({
      documents: [
        {
          id: '1',
          filename: 'Q3_Report.pdf',
          upload_date: '2023-10-01T12:00:00Z',
          status: 'ready',
          page_count: 5,
        },
        {
          id: '2',
          filename: 'Employee_Handbook.pdf',
          upload_date: '2023-10-02T12:00:00Z',
          status: 'processing',
        }
      ],
      total: 2,
    });
    
    renderWithProviders(<DocumentsPage />);
    
    // Check if the titles are rendered (without .pdf)
    await waitFor(() => {
      expect(screen.getByText('Q3_Report')).toBeInTheDocument();
      expect(screen.getByText('Employee_Handbook')).toBeInTheDocument();
    });
    
    // Check total count string
    expect(screen.getByText(/2 documents/)).toBeInTheDocument();
  });

  it('calls delete API when delete button is clicked', async () => {
    vi.spyOn(documentsApi, 'getAll').mockResolvedValue({
      documents: [
        {
          id: '1',
          filename: 'Q3_Report.pdf',
          upload_date: '2023-10-01T12:00:00Z',
          status: 'ready',
        }
      ],
      total: 1,
    });

    const deleteSpy = vi.spyOn(documentsApi, 'delete').mockResolvedValue(undefined);
    
    renderWithProviders(<DocumentsPage />);
    
    // Wait for render
    await waitFor(() => {
      expect(screen.getByText('Q3_Report')).toBeInTheDocument();
    });
    
    const deleteButton = screen.getByRole('button', { name: /Delete Q3_Report/i });
    fireEvent.click(deleteButton);
    
    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith('1');
    });
  });
});
