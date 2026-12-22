import { formatBytes } from '@/lib/registration/files';
import type { UploadState } from '../hooks/use-document-uploads';
import { FileName } from './file-name';

/** Real progress of the upload. At 100% the server still looks inside the file. */
export function UploadProgress({
  name,
  upload,
  onCancel
}: {
  name: string;
  upload: Extract<UploadState, { kind: 'sending' }>;
  onCancel: () => void;
}) {
  const percent = Math.floor((upload.sent / upload.total) * 100);
  const note =
    percent >= 100
      ? 'Checking the file…'
      : `${percent}%, ${formatBytes(upload.sent)} of ${formatBytes(upload.total)}`;
  return (
    <>
      <FileName name={upload.name} note={note} />
      <div
        role='progressbar'
        aria-label={`Uploading ${name}`}
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className='bg-muted h-2 overflow-hidden rounded-full'
      >
        <div className='bg-primary h-full rounded-full' style={{ width: `${percent}%` }} />
      </div>
      <button
        type='button'
        onClick={onCancel}
        className='text-primary self-start font-medium underline-offset-4 hover:underline'
      >
        Cancel
      </button>
    </>
  );
}
