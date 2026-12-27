'use client';

import { FieldError, useFieldContext, useFieldInvalid } from '@kiranamart/ui-web';
import type { PhotoKind } from '../../types';
import type { PhotoUploads } from '../hooks/use-photo-uploads';
import type { FormPhoto } from '../lib/values';
import { FormSection } from './form-section';
import { PhotoSlot } from './photo-slot';

const HELP =
  'Take them in good light, sharp enough to read the label. JPG, PNG or WebP, at least 800 x 800 px, up to 10 MB each, up to 6 photos.';

/** Front, back with the label, and more. Loose items have no label, so no back. */
export function PhotosSection({
  uploads,
  loose,
  max
}: {
  uploads: PhotoUploads;
  loose: boolean;
  max: number;
}) {
  const field = useFieldContext<FormPhoto[]>();
  const isInvalid = useFieldInvalid();
  const photos = field.state.value;
  const others = photos.filter(({ kind }) => kind === 'other');
  const otherUploads = uploads.uploads.filter(({ kind }) => kind === 'other');
  const remove = (id: string) => field.handleChange(photos.filter((photo) => photo.id !== id));

  const single = (kind: Exclude<PhotoKind, 'other'>, title: string, required: boolean) => {
    const photo = photos.find((p) => p.kind === kind);
    return (
      <PhotoSlot
        title={title}
        required={required}
        missing={isInvalid && !photo ? 'Add this photo' : undefined}
        photo={photo}
        preview={photo && uploads.previews[photo.id]}
        upload={uploads.uploads.find((u) => u.kind === kind)}
        onPick={(file) => uploads.send(kind, file)}
        onRemove={() => photo && remove(photo.id)}
        onDrop={() =>
          uploads.uploads.filter((u) => u.kind === kind).forEach((u) => uploads.drop(u.key))
        }
      />
    );
  };
  const back = photos.some(({ kind }) => kind === 'back');
  // The places of the front and the back are kept free.
  const room = max - (loose && !back ? 1 : 2) - others.length - otherUploads.length;
  // The two missing ones say it themselves; this is what the server says about a photo.
  const errors = field.state.meta.errors as Array<{ message?: string } | undefined>;
  const complete = photos.some(({ kind }) => kind === 'front') && (loose || back);

  return (
    <FormSection title='Photos' help={HELP}>
      <ul aria-label='Photos' className='flex flex-wrap gap-4'>
        {single('front', loose ? 'The item' : 'Front of the pack', true)}
        {/* Stays when the back was there before "Loose" was picked, so nothing is lost unseen. */}
        {(!loose || back) && single('back', 'Back with the label', !loose)}
        {others.map((photo, i) => (
          <PhotoSlot
            key={photo.id}
            title={`More, photo ${i + 1}`}
            photo={photo}
            preview={uploads.previews[photo.id]}
            onPick={() => {}}
            onRemove={() => remove(photo.id)}
            onDrop={() => {}}
          />
        ))}
        {otherUploads.map((upload, i) => (
          <PhotoSlot
            key={upload.key}
            title={`More, photo ${others.length + i + 1}`}
            upload={upload}
            onPick={(file) => uploads.send('other', file)}
            onRemove={() => {}}
            onDrop={() => uploads.drop(upload.key)}
          />
        ))}
        {room > 0 && (
          <PhotoSlot
            title='More'
            onPick={(file) => uploads.send('other', file)}
            onRemove={() => {}}
            onDrop={() => {}}
          />
        )}
      </ul>
      {isInvalid && complete && (
        <div data-file-error tabIndex={-1}>
          <FieldError errors={errors} />
        </div>
      )}
    </FormSection>
  );
}
