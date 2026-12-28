'use client';

import { Button, buttonVariants, cn } from '@kiranamart/ui-web';
import Link from 'next/link';
import { useState } from 'react';
import { FormAlert } from '@/features/auth/components/form-alert';
import { failureText } from '@/lib/api/failure-text';
import { atLocation, NEW_STOCK_FILE_PATH, STOCK_PATH } from '../../shared/lib/paths';
import type { StockFile } from '../../types';
import { useCheckStockFile } from '../api/use-check-stock-file';
import { useStartStockFile } from '../api/use-start-stock-file';
import { canGoOn, changesCount, countsOf, hasStarted, isCheckTooOld } from '../lib/file-state';
import { ErrorFileButton } from './error-file-button';
import { SaveFileDialog } from './save-file-dialog';

/** The way on: save, check again, save the rest, or another file. */
export function FileActions({ file }: { file: StockFile }) {
  const [asking, setAsking] = useState(false);
  const check = useCheckStockFile(file);
  const goOn = useStartStockFile(file);
  const { change } = countsOf(file);
  const stopped = !hasStarted(file) && ['failed', 'cancelled'].includes(file.status);
  const again = file.has_file && (stopped || isCheckTooOld(file));
  const failure = check.error
    ? failureText('check the file', check.error)
    : goOn.error && failureText('save the rest', goOn.error);
  return (
    <>
      {failure && <FormAlert>{failure}</FormAlert>}
      <div className='flex flex-col-reverse gap-2 sm:flex-row sm:flex-wrap sm:justify-end'>
        {hasStarted(file) ? (
          <Link
            href={atLocation(STOCK_PATH, file.location.id)}
            className={cn(buttonVariants({ variant: 'outline', size: 'lg' }))}
          >
            Go to stock
          </Link>
        ) : (
          <Link
            href={atLocation(NEW_STOCK_FILE_PATH, file.location.id)}
            className={cn(buttonVariants({ variant: 'outline', size: 'lg' }))}
          >
            Choose another file
          </Link>
        )}
        <ErrorFileButton file={file} />
        {again && (
          <Button size='lg' loading={check.isPending} onClick={() => check.mutate()}>
            Check again
          </Button>
        )}
        {file.status === 'checked' && !again && (
          <Button size='lg' disabled={change === 0} onClick={() => setAsking(true)}>
            Save {changesCount(change)}
          </Button>
        )}
        {canGoOn(file) && (
          <Button size='lg' loading={goOn.isPending} onClick={() => goOn.mutate(true)}>
            Save the other {change}
          </Button>
        )}
      </div>
      {asking && <SaveFileDialog file={file} onClose={() => setAsking(false)} />}
    </>
  );
}
