'use client';

import { Button, buttonVariants, cn } from '@kiranamart/ui-web';
import Link from 'next/link';
import { FormAlert } from '@/features/auth/components/form-alert';
import { plural } from '@/features/listings/shared/lib/names';
import { failureText } from '@/lib/api/failure-text';
import { STOCK_FILES_PATH } from '../../shared/lib/paths';
import type { StockFile } from '../../types';
import { useCancelStockFile } from '../api/use-cancel-stock-file';

/** Checking or saving, in the background. The API gives no progress, so none is made up. */
export function FileWorking({ file, canManage }: { file: StockFile; canManage: boolean }) {
  const cancel = useCancelStockFile(file);
  const saving = file.status === 'saving';
  const waits = file.waits_for;
  const count = saving ? (file.counts?.change ?? 0) : file.rows;
  const rows = plural(count, saving ? 'change' : 'row');
  const title = waits
    ? 'Waiting for another file'
    : `${saving ? 'Saving' : 'Checking'} ${count > 0 ? rows : 'the file'}`;
  const text = waits
    ? `${waits.created_by_name} is saving ${waits.number}. Your file starts right after it.`
    : saving
      ? 'You can leave this page, saving goes on.'
      : 'Nothing is saved yet. You can leave this page and come back from the list of files.';
  return (
    <div className='flex flex-col items-start gap-4 rounded-xl border p-6 text-sm md:p-10'>
      <div role='status' className='flex w-full flex-col gap-3'>
        <h2 className='text-lg font-semibold'>{title}…</h2>
        <div aria-hidden='true' className='bg-muted h-2 overflow-hidden rounded-full'>
          {!waits && (
            <div className='bg-primary h-full w-1/3 rounded-full motion-safe:animate-pulse' />
          )}
        </div>
        <p className='text-muted-foreground'>{text}</p>
      </div>
      {cancel.error && <FormAlert>{failureText('cancel the file', cancel.error)}</FormAlert>}
      <div className='flex flex-wrap gap-2'>
        {!saving && canManage && (
          <Button
            variant='outline'
            size='lg'
            loading={cancel.isPending}
            onClick={() => cancel.mutate()}
          >
            Cancel
          </Button>
        )}
        <Link
          href={STOCK_FILES_PATH}
          className={cn(buttonVariants({ variant: 'outline', size: 'lg' }))}
        >
          Back to stock files
        </Link>
      </div>
    </div>
  );
}
