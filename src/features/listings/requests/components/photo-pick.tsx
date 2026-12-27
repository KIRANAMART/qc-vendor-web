'use client';

import { Button } from '@kiranamart/ui-web';
import { useRef } from 'react';
import { PHOTO_TYPES } from '@/lib/catalog/photos';

/** Opens the camera or gallery on a phone, the file window on a computer. */
export function PhotoPick({
  label,
  title,
  invalid,
  onPick
}: {
  label: string;
  /** Which photo, for screen readers: "Add photo: Front of the pack". */
  title: string;
  invalid?: boolean;
  onPick: (file: File) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button
        type='button'
        variant='outline'
        aria-label={`${label}: ${title}`}
        data-invalid={invalid || undefined}
        onClick={() => input.current?.click()}
      >
        {label}
      </Button>
      <input
        ref={input}
        type='file'
        hidden
        accept={PHOTO_TYPES.join(',')}
        data-photo={title}
        onChange={(event) => {
          const file = event.target.files?.[0];
          // The same file can be picked again after an error.
          event.target.value = '';
          if (file) onPick(file);
        }}
      />
    </>
  );
}
