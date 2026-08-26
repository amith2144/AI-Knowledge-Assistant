import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import ChatComposer from './ChatComposer';

describe('ChatComposer', () => {
  it('renders correctly', () => {
    render(<ChatComposer onSend={vi.fn()} isLoading={false} />);
    expect(screen.getByPlaceholderText(/Ask anything about your company/i)).toBeInTheDocument();
  });

  it('allows typing and enables the send button', async () => {
    const user = userEvent.setup();
    render(<ChatComposer onSend={vi.fn()} isLoading={false} />);
    
    const textarea = screen.getByPlaceholderText(/Ask anything about your company/i);
    const sendButton = screen.getByRole('button', { name: /Send message/i });

    // Button should be disabled initially
    expect(sendButton).toBeDisabled();

    await user.type(textarea, 'Hello world');
    
    // Button should be enabled after typing
    expect(sendButton).not.toBeDisabled();
    expect(textarea).toHaveValue('Hello world');
  });

  it('calls onSend when the form is submitted', async () => {
    const handleSend = vi.fn();
    const user = userEvent.setup();
    render(<ChatComposer onSend={handleSend} isLoading={false} />);
    
    const textarea = screen.getByPlaceholderText(/Ask anything about your company/i);
    const sendButton = screen.getByRole('button', { name: /Send message/i });

    await user.type(textarea, 'How does this work?');
    await user.click(sendButton);

    expect(handleSend).toHaveBeenCalledTimes(1);
    expect(handleSend).toHaveBeenCalledWith('How does this work?');
  });

  it('submits on Enter key (without shift)', async () => {
    const handleSend = vi.fn();
    const user = userEvent.setup();
    render(<ChatComposer onSend={handleSend} isLoading={false} />);
    
    const textarea = screen.getByPlaceholderText(/Ask anything about your company/i);

    await user.type(textarea, 'Test message{Enter}');

    expect(handleSend).toHaveBeenCalledTimes(1);
    expect(handleSend).toHaveBeenCalledWith('Test message');
  });

  it('does not submit on Shift+Enter', async () => {
    const handleSend = vi.fn();
    const user = userEvent.setup();
    render(<ChatComposer onSend={handleSend} isLoading={false} />);
    
    const textarea = screen.getByPlaceholderText(/Ask anything about your company/i);

    await user.type(textarea, 'Test message{Shift>}{Enter}{/Shift}');

    expect(handleSend).not.toHaveBeenCalled();
    expect(textarea).toHaveValue('Test message\n');
  });

  it('disables the textarea and shows a stop button while generating', () => {
    const handleStop = vi.fn();
    render(<ChatComposer onSend={vi.fn()} onStop={handleStop} isLoading={true} />);
    
    const textarea = screen.getByPlaceholderText(/Ask anything about your company/i);
    expect(textarea).toBeDisabled();

    // The send button should now be a stop button
    const stopButton = screen.getByRole('button', { name: /Stop generation/i });
    expect(stopButton).toBeInTheDocument();
    
    fireEvent.click(stopButton);
    expect(handleStop).toHaveBeenCalledTimes(1);
  });
});
