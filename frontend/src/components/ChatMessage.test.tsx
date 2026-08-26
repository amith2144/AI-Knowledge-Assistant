import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import ChatMessage from './ChatMessage';
import type { Message, Citation } from '@/types';

vi.mock('@/components/CitationBadge', () => ({
  default: ({ citation, number }: { citation: Citation, number: number }) => (
    <button data-testid="citation-badge">[{number}] {citation.document_filename}</button>
  ),
}));

describe('ChatMessage', () => {
  const mockCitations: Citation[] = [
    {
      id: 1,
      citation_number: 1,
      document_id: 123,
      document_filename: 'Report.pdf',
      chunk_text: 'Test content',
      page_number: 1,
    }
  ];

  it('renders user message without markdown or citations', () => {
    const message: Message = {
      id: 1,
      chat_id: 'chat-1',
      role: 'user',
      content: 'What is the report about?',
      created_at: '2023-10-01T00:00:00Z',
    };

    render(<ChatMessage message={message} />);
    
    expect(screen.getByText('What is the report about?')).toBeInTheDocument();
    expect(screen.queryByTestId('citation-badge')).not.toBeInTheDocument();
  });

  it('renders ai message and passes citations correctly', () => {
    const message: Message = {
      id: 2,
      chat_id: 'chat-1',
      role: 'assistant',
      content: 'According to the report, it is good [1].',
      created_at: '2023-10-01T00:00:01Z',
      citations: mockCitations,
    };

    render(<ChatMessage message={message} onCitationClick={vi.fn()} />);
    
    expect(screen.getByText(/According to the report, it is good/)).toBeInTheDocument();
    
    // Check if the citation badge was rendered
    const citationBadge = screen.getByTestId('citation-badge');
    expect(citationBadge).toBeInTheDocument();
    expect(citationBadge).toHaveTextContent('[1] Report.pdf');
  });

});
