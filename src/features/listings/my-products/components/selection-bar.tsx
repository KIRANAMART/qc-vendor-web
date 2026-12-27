'use client';

import { Button, toast } from '@kiranamart/ui-web';
import { useState } from 'react';
import type { OwnLocation } from '@/features/locations/types';
import { failureText } from '@/lib/api/failure-text';
import { usePauseListings } from '../api/use-pause-listings';
import { useRemoveListings } from '../api/use-remove-listings';
import { useResumeListings } from '../api/use-resume-listings';
import type { Selection } from '../hooks/use-selection';
import { bulkText, type BulkResult } from '../lib/results';
import { CopyDialog } from './copy-dialog';
import { RemoveManyDialog } from './remove-many-dialog';

/** Takes the place of the filters while products are ticked. */
export function SelectionBar({
  selection,
  locations
}: {
  selection: Selection;
  locations: OwnLocation[];
}) {
  const pause = usePauseListings();
  const resume = useResumeListings();
  const remove = useRemoveListings();
  const [open, setOpen] = useState<'copy' | 'remove' | null>(null);
  const { selected } = selection;
  const ids = selected.map(({ id }) => id);
  const busy = pause.isPending || resume.isPending || remove.isPending;

  const run = async (
    change: { mutateAsync: (ids: string[]) => Promise<BulkResult> },
    verb: string,
    what: string
  ) => {
    try {
      const result = await change.mutateAsync(ids);
      const show = result.failed.length > 0 ? toast.warning : toast.success;
      show(bulkText(result, verb));
      selection.clear();
    } catch (error) {
      toast.error(failureText(what, error));
    }
    setOpen(null);
  };

  return (
    <div
      role='toolbar'
      aria-label='Selected products'
      className='border-primary/30 bg-primary/10 flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2'
    >
      <strong className='w-full text-sm sm:mr-2 sm:w-auto'>{ids.length} selected</strong>
      <Button
        variant='outline'
        size='lg'
        disabled={busy}
        onClick={() => void run(pause, 'paused', 'pause them')}
      >
        Pause
      </Button>
      <Button
        variant='outline'
        size='lg'
        disabled={busy}
        onClick={() => void run(resume, 'put on sale', 'put them on sale')}
      >
        Put on sale
      </Button>
      {locations.length > 1 && (
        <Button variant='outline' size='lg' disabled={busy} onClick={() => setOpen('copy')}>
          Copy to…
        </Button>
      )}
      <Button variant='outline' size='lg' disabled={busy} onClick={() => setOpen('remove')}>
        Remove
      </Button>
      <Button variant='ghost' size='lg' disabled={busy} onClick={selection.clear}>
        Cancel
      </Button>
      {open === 'copy' && (
        <CopyDialog
          listings={selected}
          locations={locations}
          onClose={() => setOpen(null)}
          onDone={() => {
            setOpen(null);
            selection.clear();
          }}
        />
      )}
      {open === 'remove' && (
        <RemoveManyDialog
          count={ids.length}
          pending={remove.isPending}
          onRemove={() => void run(remove, 'removed', 'remove them')}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  );
}
