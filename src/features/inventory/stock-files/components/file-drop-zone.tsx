'use client';

import { Button, cn } from '@kiranamart/ui-web';
import { useRef } from 'react';
import { useFileDrop } from '../hooks/use-file-drop';

/** Takes one CSV, chosen or dropped anywhere on the page. */
export function FileDropZone({ onFile }: { onFile: (file: File) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const over = useFileDrop(onFile);
  return (
    <div
      className={cn(
        'flex flex-col items-center gap-3 rounded-xl border-2 border-dashed p-8 text-center text-sm',
        over && 'border-primary bg-primary/10'
      )}
    >
      <strong className='hidden text-base md:block'>
        {over ? 'Drop to use this file' : 'Drop your CSV file here'}
      </strong>
      <Button type='button' variant='outline' size='lg' onClick={() => input.current?.click()}>
        Choose a file
      </Button>
      <input
        ref={input}
        type='file'
        accept='.csv,text/csv'
        aria-label='Choose a CSV file'
        className='sr-only'
        tabIndex={-1}
        onChange={(event) => {
          const file = event.target.files?.[0];
          // The same file can be chosen again after it was corrected.
          event.target.value = '';
          if (file) onFile(file);
        }}
      />
      <span className='text-muted-foreground'>CSV (UTF-8), up to 5,000 rows and 10 MB</span>
    </div>
  );
}
