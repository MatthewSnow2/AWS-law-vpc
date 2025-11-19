/**
 * Component tests for FileUpload
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { FileUpload } from '../FileUpload';

describe('FileUpload Component', () => {
  const mockOnUpload = vi.fn();

  beforeEach(() => {
    mockOnUpload.mockClear();
  });

  it('should render upload area with drag hint', () => {
    render(
      <FileUpload
        conversationId="conv-123"
        matterId="matter-456"
        onUpload={mockOnUpload}
        isLoading={false}
      />
    );

    expect(screen.getByText(/drag files here/i)).toBeInTheDocument();
    expect(screen.getByText(/PDF, DOCX, DOC, TXT/i)).toBeInTheDocument();
  });

  it('should render file input element', () => {
    render(
      <FileUpload
        conversationId="conv-123"
        matterId="matter-456"
        onUpload={mockOnUpload}
        isLoading={false}
      />
    );

    const input = screen.getByRole('button', { name: /select files/i });
    expect(input).toBeInTheDocument();
  });

  it('should handle file selection from input', async () => {
    render(
      <FileUpload
        conversationId="conv-123"
        matterId="matter-456"
        onUpload={mockOnUpload}
        isLoading={false}
      />
    );

    const file = new File(['content'], 'test.pdf', { type: 'application/pdf' });
    const input = screen.getByRole('button', { name: /select files/i })
      .parentElement?.querySelector('input[type="file"]') as HTMLInputElement;

    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => {
      expect(mockOnUpload).toHaveBeenCalledWith(file);
    });
  });

  it('should show drag over state', () => {
    const { container } = render(
      <FileUpload
        conversationId="conv-123"
        matterId="matter-456"
        onUpload={mockOnUpload}
        isLoading={false}
      />
    );

    const dropZone = container.querySelector('[class*="border-dashed"]');

    fireEvent.dragOver(dropZone!);
    expect(dropZone).toHaveClass('border-blue-500');

    fireEvent.dragLeave(dropZone!);
    expect(dropZone).not.toHaveClass('border-blue-500');
  });

  it('should handle drop event', async () => {
    render(
      <FileUpload
        conversationId="conv-123"
        matterId="matter-456"
        onUpload={mockOnUpload}
        isLoading={false}
      />
    );

    const file = new File(['content'], 'contract.pdf', {
      type: 'application/pdf',
    });
    const dataTransfer = {
      files: [file],
      items: [{ kind: 'file', type: 'application/pdf' }],
      types: ['Files'],
    };

    const dropZone = screen.getByText(/drag files here/i).parentElement!;

    fireEvent.drop(dropZone, { dataTransfer });

    await waitFor(() => {
      expect(mockOnUpload).toHaveBeenCalledWith(file);
    });
  });

  it('should reject non-document files', async () => {
    const { container } = render(
      <FileUpload
        conversationId="conv-123"
        matterId="matter-456"
        onUpload={mockOnUpload}
        isLoading={false}
      />
    );

    const file = new File(['content'], 'image.jpg', { type: 'image/jpeg' });
    const dataTransfer = {
      files: [file],
      items: [{ kind: 'file', type: 'image/jpeg' }],
      types: ['Files'],
    };

    const dropZone = screen.getByText(/drag files here/i).parentElement!;

    fireEvent.drop(dropZone, { dataTransfer });

    await waitFor(() => {
      expect(screen.getByText(/invalid file type/i)).toBeInTheDocument();
    });
  });

  it('should reject files exceeding size limit', async () => {
    render(
      <FileUpload
        conversationId="conv-123"
        matterId="matter-456"
        onUpload={mockOnUpload}
        isLoading={false}
      />
    );

    // Create a mock large file (51MB)
    const largeFile = new File(['x'.repeat(51 * 1024 * 1024)], 'large.pdf', {
      type: 'application/pdf',
    });

    const dataTransfer = {
      files: [largeFile],
      items: [{ kind: 'file', type: 'application/pdf' }],
      types: ['Files'],
    };

    const dropZone = screen.getByText(/drag files here/i).parentElement!;

    fireEvent.drop(dropZone, { dataTransfer });

    await waitFor(() => {
      expect(screen.getByText(/exceeds maximum size/i)).toBeInTheDocument();
    });
  });

  it('should support multiple file formats', async () => {
    render(
      <FileUpload
        conversationId="conv-123"
        matterId="matter-456"
        onUpload={mockOnUpload}
        isLoading={false}
      />
    );

    const formats = [
      { name: 'test.pdf', type: 'application/pdf' },
      { name: 'test.docx', type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
      { name: 'test.txt', type: 'text/plain' },
    ];

    for (const format of formats) {
      const file = new File(['content'], format.name, { type: format.type });
      const dataTransfer = {
        files: [file],
        items: [{ kind: 'file', type: format.type }],
        types: ['Files'],
      };

      const dropZone = screen.getByText(/drag files here/i).parentElement!;
      fireEvent.drop(dropZone, { dataTransfer });

      await waitFor(() => {
        expect(mockOnUpload).toHaveBeenCalledWith(file);
      });
    }
  });

  it('should show loading state', () => {
    render(
      <FileUpload
        conversationId="conv-123"
        matterId="matter-456"
        onUpload={mockOnUpload}
        isLoading={true}
      />
    );

    expect(screen.getByText(/uploading/i)).toBeInTheDocument();
  });

  it('should clear error after new upload attempt', async () => {
    const { rerender } = render(
      <FileUpload
        conversationId="conv-123"
        matterId="matter-456"
        onUpload={mockOnUpload}
        isLoading={false}
      />
    );

    // First upload - invalid file
    const invalidFile = new File(['content'], 'image.jpg', {
      type: 'image/jpeg',
    });
    const dropZone = screen.getByText(/drag files here/i).parentElement!;

    fireEvent.drop(dropZone, {
      dataTransfer: {
        files: [invalidFile],
        items: [{ kind: 'file', type: 'image/jpeg' }],
        types: ['Files'],
      },
    });

    await waitFor(() => {
      expect(screen.getByText(/invalid file type/i)).toBeInTheDocument();
    });

    // Second upload - valid file
    const validFile = new File(['content'], 'test.pdf', {
      type: 'application/pdf',
    });

    fireEvent.drop(dropZone, {
      dataTransfer: {
        files: [validFile],
        items: [{ kind: 'file', type: 'application/pdf' }],
        types: ['Files'],
      },
    });

    await waitFor(() => {
      expect(mockOnUpload).toHaveBeenCalledWith(validFile);
    });
  });
});
