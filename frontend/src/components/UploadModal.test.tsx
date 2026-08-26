import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import UploadModal from './UploadModal';

// Mock documentsApi
vi.mock('@/services/api', () => ({
  documentsApi: {
    upload: vi.fn(),
  }
}));

describe('UploadModal', () => {
  it('renders correctly', () => {
    const handleClose = vi.fn();
    render(<UploadModal onClose={handleClose} />);
    
    expect(screen.getByText('Add to knowledge base')).toBeInTheDocument();
    expect(screen.getByText('Drag & drop PDFs here')).toBeInTheDocument();
  });

  it('closes when the close button is clicked', async () => {
    const handleClose = vi.fn();
    render(<UploadModal onClose={handleClose} />);
    
    const user = userEvent.setup();
    const closeButton = screen.getByText('Close');
    await user.click(closeButton);
    
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('rejects files larger than 50MB', () => {
    render(<UploadModal onClose={vi.fn()} />);
    
    // Create a mock File that exceeds 50MB
    const largeFile = new File([''], 'huge.pdf', { type: 'application/pdf' });
    Object.defineProperty(largeFile, 'size', { value: 55 * 1024 * 1024 }); // 55MB

    const input = screen.getByTestId('file-upload-input') as HTMLInputElement;
    
    // Simulate file selection
    fireEvent.change(input, { target: { files: [largeFile] } });
    
    // Should show error for large file
    expect(screen.getByText('huge.pdf')).toBeInTheDocument();
    expect(screen.getByText('File exceeds 50MB limit')).toBeInTheDocument();
  });
});
