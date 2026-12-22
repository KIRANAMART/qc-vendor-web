'use client';

import { Button } from '@kiranamart/ui-web';
import { useRef } from 'react';

const link = 'text-primary font-medium underline-offset-4 hover:underline disabled:opacity-50';

/**
 * Take photo (phones: opens the back camera), Choose file, or View + Replace for a saved file. The
 * phone's own sheet then offers gallery or files. iPhones turn their photos into JPG for this `accept`.
 */
export function FilePicker({
  name,
  disabled,
  onPick,
  viewId,
  replace = false,
  dropHint = false,
  showLimits = false
}: {
  name: string;
  disabled: boolean;
  onPick: (file: File) => void;
  /** Id of the saved file, for View. */
  viewId?: string;
  replace?: boolean;
  dropHint?: boolean;
  showLimits?: boolean;
}) {
  const chooser = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);

  const picked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // So the same file can be chosen again after an error.
    e.target.value = '';
    if (file) onPick(file);
  };
  const input = { type: 'file', hidden: true, disabled, onChange: picked } as const;

  return (
    <>
      <input
        ref={chooser}
        {...input}
        aria-label={`Choose ${name} file`}
        accept='application/pdf,image/jpeg,image/png'
      />
      <input
        ref={camera}
        {...input}
        aria-label={`Take a photo of ${name}`}
        accept='image/jpeg,image/png'
        capture='environment'
      />
      <div className='flex flex-wrap items-center gap-x-4 gap-y-2'>
        {viewId && (
          <a
            href={`/api/registration/files/${viewId}`}
            target='_blank'
            rel='noopener'
            aria-label={`View ${name}`}
            className={link}
          >
            View
          </a>
        )}
        {replace ? (
          <button
            type='button'
            disabled={disabled}
            aria-label={`Replace ${name}`}
            className={link}
            onClick={() => chooser.current?.click()}
          >
            Replace
          </button>
        ) : (
          <div className='flex flex-wrap items-center gap-2'>
            <Button
              type='button'
              variant='outline'
              size='lg'
              disabled={disabled}
              aria-label={`Take a photo of ${name}`}
              className='md:hidden'
              onClick={() => camera.current?.click()}
            >
              Take photo
            </Button>
            <Button
              type='button'
              variant='outline'
              size='lg'
              disabled={disabled}
              aria-label={`Choose file for ${name}`}
              onClick={() => chooser.current?.click()}
            >
              Choose file
            </Button>
            {dropHint && (
              <span className='text-muted-foreground hidden md:inline'>or drop it here</span>
            )}
          </div>
        )}
      </div>
      {showLimits && (
        <span className='text-muted-foreground text-xs'>PDF, JPG or PNG, up to 5 MB</span>
      )}
    </>
  );
}
