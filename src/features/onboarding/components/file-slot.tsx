'use client';

import { Button, cn } from '@kiranamart/ui-web';
import { formatBytes } from '@/lib/registration/files';
import type { UploadState } from '../hooks/use-document-uploads';
import { useFileDrop } from '../hooks/use-file-drop';
import type { ApplicationFile } from '../types';
import { FileName } from './file-name';
import { FilePicker } from './file-picker';
import { UploadProgress } from './upload-progress';

export interface FileSlotProps {
  /** As used inside a sentence: "PAN card". */
  name: string;
  file?: ApplicationFile;
  upload?: UploadState;
  /** "Save and continue" was pressed without this file. */
  missing?: boolean;
  /** Status page: "old" = the file staff refused, "new" = sent since then. */
  asked?: 'old' | 'new';
  disabled?: boolean;
  onSend: (file: File) => void;
  onCancel: () => void;
  onDismiss: () => void;
}

/** The upload box of one document, with every state of VND-W3 step 3. */
export function FileSlot({
  name,
  file,
  upload,
  missing = false,
  asked,
  disabled = false,
  onSend,
  onCancel,
  onDismiss
}: FileSlotProps) {
  const { ref, dragging } = useFileDrop<HTMLDivElement>(disabled, onSend);
  const failed = upload?.kind === 'problem';
  const picker = { name, disabled, onPick: onSend };

  return (
    <div
      ref={ref}
      role='group'
      aria-label={`${name} file`}
      data-file-error={failed || missing || undefined}
      className={cn(
        'flex min-h-24 flex-col justify-center gap-2 rounded-lg border p-3 text-sm',
        !file && !upload && 'border-2 border-dashed',
        file && !upload && (asked === 'old' ? 'border-warning' : 'border-success'),
        (failed || missing) && 'border-destructive border-2 border-solid',
        dragging && 'border-primary bg-primary/10 border-2 border-dashed'
      )}
    >
      {dragging ? (
        <div className='pointer-events-none flex flex-col items-center'>
          <strong>Drop to upload</strong>
          <span className='text-muted-foreground text-xs'>1 file for {name}</span>
        </div>
      ) : upload?.kind === 'sending' ? (
        <UploadProgress name={name} upload={upload} onCancel={onCancel} />
      ) : upload?.kind === 'problem' ? (
        <>
          <FileName name={upload.name} note={upload.note} />
          <p role='alert' className='text-destructive'>
            {upload.message}
          </p>
          {upload.file ? (
            <div className='flex flex-wrap gap-2'>
              <Button
                type='button'
                variant='outline'
                onClick={() => upload.file && onSend(upload.file)}
              >
                Try again
              </Button>
              <Button type='button' variant='ghost' onClick={onDismiss}>
                Remove
              </Button>
            </div>
          ) : (
            <FilePicker {...picker} />
          )}
          {file && (
            <p className='text-muted-foreground text-xs'>{file.file_name} is still saved.</p>
          )}
        </>
      ) : file && asked === 'old' ? (
        <>
          <FileName name={file.file_name} note='The file you sent' />
          <FilePicker {...picker} viewId={file.id} showLimits />
        </>
      ) : file ? (
        <>
          <FileName name={file.file_name} note={formatBytes(file.size_bytes)} />
          <div className='flex flex-wrap items-center gap-x-4 gap-y-2'>
            <span className='text-success font-medium'>
              ✓ {asked === 'new' ? 'New file' : 'Uploaded'}
            </span>
            <FilePicker {...picker} viewId={file.id} replace />
          </div>
        </>
      ) : (
        <>
          <FilePicker {...picker} dropHint showLimits={!missing} />
          {missing && (
            <p role='alert' className='text-destructive'>
              Add your {name}
            </p>
          )}
        </>
      )}
    </div>
  );
}
