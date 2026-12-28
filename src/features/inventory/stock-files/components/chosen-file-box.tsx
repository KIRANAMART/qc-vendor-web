import { Button } from '@kiranamart/ui-web';
import { plural } from '@/features/listings/shared/lib/names';
import { formatBytes } from '@/lib/registration/files';
import type { ChosenFile } from '../lib/chosen-file';

/** The CSV that was picked, and how far it is on its way. */
export function ChosenFileBox({
  chosen,
  percent,
  onCancel,
  onRemove
}: {
  chosen: ChosenFile;
  /** null while nothing is sent. */
  percent: number | null;
  onCancel: () => void;
  onRemove: () => void;
}) {
  const sending = percent !== null;
  return (
    <div className='flex flex-col gap-3 rounded-xl border p-4 text-sm'>
      <div className='flex items-center justify-between gap-3'>
        <span className='flex min-w-0 flex-col'>
          <strong className='wrap-anywhere'>{chosen.file.name}</strong>
          <span className='text-muted-foreground'>
            {plural(chosen.rows, 'row')}, {formatBytes(chosen.file.size)}
          </span>
        </span>
        <Button type='button' variant='outline' size='lg' onClick={sending ? onCancel : onRemove}>
          {sending ? 'Cancel upload' : 'Remove'}
        </Button>
      </div>
      {sending && (
        <div className='flex flex-col gap-1.5'>
          <div
            role='progressbar'
            aria-label='Uploading'
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            className='bg-muted h-2 overflow-hidden rounded-full'
          >
            <div className='bg-primary h-full rounded-full' style={{ width: `${percent}%` }} />
          </div>
          <span>{percent < 100 ? `Uploading, ${percent}%` : 'Reading the file…'}</span>
        </div>
      )}
    </div>
  );
}
