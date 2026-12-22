import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { testFile } from '../test-application';
import { FileSlot, type FileSlotProps } from './file-slot';

const PDF = new File(['%PDF-1.4'], 'new.pdf', { type: 'application/pdf' });

function show(props: Partial<FileSlotProps> = {}) {
  const calls = { onSend: vi.fn(), onCancel: vi.fn(), onDismiss: vi.fn() };
  render(<FileSlot name='PAN card' {...calls} {...props} />);
  return calls;
}

describe('FileSlot', () => {
  it('empty: choose a file, or drop it', () => {
    const { onSend } = show();
    fireEvent.change(screen.getByLabelText('Choose PAN card file'), { target: { files: [PDF] } });
    expect(onSend).toHaveBeenCalledWith(PDF);
    const slot = screen.getByRole('group', { name: 'PAN card file' });
    fireEvent.dragOver(slot);
    expect(screen.getByText('Drop to upload')).toBeInTheDocument();
    fireEvent.drop(slot, { dataTransfer: { files: [PDF] } });
    expect(onSend).toHaveBeenCalledTimes(2);
    expect(screen.queryByText('Drop to upload')).not.toBeInTheDocument();
  });

  it('uploading: real progress and Cancel', () => {
    const upload = { kind: 'sending', name: 'pan.pdf', sent: 1_300_000, total: 2_100_000 } as const;
    const { onCancel } = show({ upload });
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '61');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalled();
  });

  it('stopped: the same file can be sent again, and the old one is still there', () => {
    const upload = {
      kind: 'problem',
      name: 'new.pdf',
      note: 'Stopped at 62%',
      message: 'The upload stopped.',
      file: PDF
    } as const;
    const { onSend, onDismiss } = show({ upload, file: testFile('pan_card') });
    expect(screen.getByRole('alert')).toHaveTextContent('The upload stopped.');
    expect(screen.getByText('pan_card.pdf is still saved.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onSend).toHaveBeenCalledWith(PDF);
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
    expect(onDismiss).toHaveBeenCalled();
  });

  it('refused: only another file helps', () => {
    show({
      upload: { kind: 'problem', name: 'a.docx', note: 'Word file', message: 'No.', file: null }
    });
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Choose file for PAN card' })).toBeEnabled();
  });

  it('uploaded: View through our own route, and Replace', () => {
    const { onSend } = show({ file: testFile('pan_card') });
    expect(screen.getByRole('link', { name: 'View PAN card' })).toHaveAttribute(
      'href',
      '/api/registration/files/doc_pan_card'
    );
    expect(screen.getByRole('button', { name: 'Replace PAN card' })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Choose PAN card file'), { target: { files: [PDF] } });
    expect(onSend).toHaveBeenCalledWith(PDF);
  });

  it('missing: says which file, and takes nothing while the page is busy', () => {
    const { onSend } = show({ missing: true, disabled: true });
    expect(screen.getByRole('alert')).toHaveTextContent('Add your PAN card');
    fireEvent.drop(screen.getByRole('group'), { dataTransfer: { files: [PDF] } });
    expect(onSend).not.toHaveBeenCalled();
  });
});
