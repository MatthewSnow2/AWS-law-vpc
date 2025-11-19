/**
 * Component tests for ChatInput
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ChatInput } from '../ChatInput';

describe('ChatInput Component', () => {
  const mockOnSendMessage = vi.fn();

  beforeEach(() => {
    mockOnSendMessage.mockClear();
  });

  it('should render input field and send button', () => {
    render(
      <ChatInput onSendMessage={mockOnSendMessage} isLoading={false} />
    );

    expect(screen.getByPlaceholderText(/type your message/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /send/i })).toBeInTheDocument();
  });

  it('should render intent selector dropdown', () => {
    render(
      <ChatInput onSendMessage={mockOnSendMessage} isLoading={false} />
    );

    expect(screen.getByDisplayValue(/general/i)).toBeInTheDocument();
  });

  it('should send message with default intent when sent', async () => {
    render(
      <ChatInput onSendMessage={mockOnSendMessage} isLoading={false} />
    );

    const input = screen.getByPlaceholderText(/type your message/i);
    const sendButton = screen.getByRole('button', { name: /send/i });

    fireEvent.change(input, { target: { value: 'Test message' } });
    fireEvent.click(sendButton);

    await waitFor(() => {
      expect(mockOnSendMessage).toHaveBeenCalledWith('Test message', 'general');
    });
  });

  it('should send message with selected intent', async () => {
    render(
      <ChatInput onSendMessage={mockOnSendMessage} isLoading={false} />
    );

    const intentSelector = screen.getByDisplayValue(/general/i);
    const input = screen.getByPlaceholderText(/type your message/i);
    const sendButton = screen.getByRole('button', { name: /send/i });

    fireEvent.change(intentSelector, { target: { value: 'summarize' } });
    fireEvent.change(input, { target: { value: 'Summarize the contract' } });
    fireEvent.click(sendButton);

    await waitFor(() => {
      expect(mockOnSendMessage).toHaveBeenCalledWith(
        'Summarize the contract',
        'summarize'
      );
    });
  });

  it('should clear input after sending', async () => {
    render(
      <ChatInput onSendMessage={mockOnSendMessage} isLoading={false} />
    );

    const input = screen.getByPlaceholderText(/type your message/i) as HTMLInputElement;
    const sendButton = screen.getByRole('button', { name: /send/i });

    fireEvent.change(input, { target: { value: 'Test' } });
    fireEvent.click(sendButton);

    await waitFor(() => {
      expect(input.value).toBe('');
    });
  });

  it('should disable send button when loading', () => {
    render(
      <ChatInput onSendMessage={mockOnSendMessage} isLoading={true} />
    );

    const sendButton = screen.getByRole('button', { name: /send/i });
    expect(sendButton).toBeDisabled();
  });

  it('should disable send button with empty message', () => {
    const { rerender } = render(
      <ChatInput onSendMessage={mockOnSendMessage} isLoading={false} />
    );

    const input = screen.getByPlaceholderText(/type your message/i);
    const sendButton = screen.getByRole('button', { name: /send/i });

    fireEvent.change(input, { target: { value: '' } });
    expect(sendButton).toBeDisabled();
  });

  it('should support submit on Enter key', async () => {
    render(
      <ChatInput onSendMessage={mockOnSendMessage} isLoading={false} />
    );

    const input = screen.getByPlaceholderText(/type your message/i);

    fireEvent.change(input, { target: { value: 'Test message' } });
    fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' });

    await waitFor(() => {
      expect(mockOnSendMessage).toHaveBeenCalledWith('Test message', 'general');
    });
  });

  it('should support all intent types', async () => {
    render(
      <ChatInput onSendMessage={mockOnSendMessage} isLoading={false} />
    );

    const intentSelector = screen.getByDisplayValue(/general/i);

    const intents = ['summarize', 'analyze', 'draft', 'review', 'search'];

    for (const intent of intents) {
      fireEvent.change(intentSelector, { target: { value: intent } });
      expect(intentSelector).toHaveValue(intent);
    }
  });

  it('should show loading state text', () => {
    render(
      <ChatInput onSendMessage={mockOnSendMessage} isLoading={true} />
    );

    expect(screen.getByText(/sending/i)).toBeInTheDocument();
  });
});
