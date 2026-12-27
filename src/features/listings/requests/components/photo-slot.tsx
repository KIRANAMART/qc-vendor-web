'use client';

import { Button } from '@kiranamart/ui-web';
import { ProductPicture } from '../../shared/components/product-picture';
import type { PhotoUpload } from '../hooks/use-photo-uploads';
import type { FormPhoto } from '../lib/values';
import { PhotoBox } from './photo-box';
import { PhotoPick } from './photo-pick';

/** One place for a photo: empty, on its way, refused, or there. */
export function PhotoSlot({
  title,
  required = false,
  missing,
  photo,
  preview,
  upload,
  onPick,
  onRemove,
  onDrop
}: {
  title: string;
  required?: boolean;
  /** The form was sent without it. */
  missing?: string;
  photo?: FormPhoto;
  preview?: string;
  upload?: PhotoUpload;
  onPick: (file: File) => void;
  onRemove: () => void;
  onDrop: () => void;
}) {
  if (upload?.problem) {
    const { file, problem } = upload;
    return (
      <PhotoBox
        title={title}
        note={<span role='alert'>{problem}</span>}
        tone='problem'
        onRemove={onDrop}
      >
        {file ? (
          <Button
            type='button'
            variant='outline'
            aria-label={`Try again: ${title}`}
            data-invalid
            onClick={() => {
              onDrop();
              onPick(file);
            }}
          >
            Try again
          </Button>
        ) : (
          <PhotoPick
            label='Try another'
            title={title}
            invalid
            onPick={(next) => {
              onDrop();
              onPick(next);
            }}
          />
        )}
      </PhotoBox>
    );
  }
  if (upload) {
    return (
      <PhotoBox title={title} note='Uploading' tone='done' onRemove={onDrop}>
        <span className='flex w-4/5 flex-col items-center gap-1.5'>
          {upload.percent}%
          <span
            role='progressbar'
            aria-label={`Uploading ${title}`}
            aria-valuenow={upload.percent}
            className='bg-border h-1.5 w-full overflow-hidden rounded-full'
          >
            <span className='bg-primary block h-full' style={{ width: `${upload.percent}%` }} />
          </span>
        </span>
      </PhotoBox>
    );
  }
  if (photo) {
    return (
      <PhotoBox
        title={title}
        note={photo.from === 'upload' ? 'Uploaded' : 'Sent last time'}
        tone='done'
        onRemove={onRemove}
      >
        <ProductPicture src={preview ?? photo.url} alt={title} size='full' />
      </PhotoBox>
    );
  }
  return (
    <PhotoBox
      title={title}
      note={missing ?? (required ? 'Required' : 'Optional')}
      tone={missing ? 'problem' : 'empty'}
    >
      <PhotoPick label='Add photo' title={title} invalid={missing !== undefined} onPick={onPick} />
    </PhotoBox>
  );
}
