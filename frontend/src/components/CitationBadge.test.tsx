import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import CitationBadge from './CitationBadge';
import type { Citation } from '@/types';

describe('CitationBadge', () => {
  const mockCitation: Citation = {
    id: 1,
    citation_number: 1,
    document_id: 123,
    document_filename: 'Q3_Financial_Report.pdf',
    chunk_text: 'Revenue increased by 15% in Q3.',
    page_number: 42,
  };

  it('renders correctly with filename and page number', () => {
    render(<CitationBadge citation={mockCitation} number={1} />);
    
    // Should show the number
    expect(screen.getByText('1')).toBeInTheDocument();
    
    // Should have title with filename and page number
    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('title', 'Q3_Financial_Report.pdf, p.42');
  });

  it('calls onClick when clicked', () => {
    const handleClick = vi.fn();
    render(<CitationBadge citation={mockCitation} number={1} onClick={handleClick} />);
    
    const button = screen.getByRole('button');
    fireEvent.click(button);
    
    expect(handleClick).toHaveBeenCalledTimes(1);
    expect(handleClick).toHaveBeenCalledWith(mockCitation);
  });

  it('handles missing page_number gracefully', () => {
    const citationWithoutPage = { ...mockCitation, page_number: undefined };
    render(<CitationBadge citation={citationWithoutPage} number={2} />);
    
    expect(screen.getByText('2')).toBeInTheDocument();
    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('title', 'Q3_Financial_Report.pdf');
  });
});
