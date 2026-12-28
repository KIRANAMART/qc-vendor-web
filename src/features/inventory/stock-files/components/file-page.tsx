'use client';

import { LoadFailed } from '@/components/load-failed';
import { FormAlert } from '@/features/auth/components/form-alert';
import { ListSkeleton } from '@/features/listings/shared/components/list-skeleton';
import { NothingHere } from '@/features/listings/shared/components/nothing-here';
import { useUrlState } from '@/features/listings/shared/hooks/use-url-state';
import { ApiError } from '@/lib/api/api-error';
import type { StockFile } from '../../types';
import { useStockFile } from '../api/use-stock-file';
import { useRefreshAfterSaving } from '../hooks/use-refresh-after-saving';
import { countsOf, currentStep, fileMessage, hasStarted, isWorking } from '../lib/file-state';
import { FileActions } from './file-actions';
import { FileInfo } from './file-info';
import { FileRows } from './file-rows';
import { FileTiles } from './file-tiles';
import { FileWorking } from './file-working';
import { FilesHeader } from './files-header';
import { SaveStepper } from './save-stepper';

/** /inventory/files/SF-000012: check, save and result are one page, whoever opens it. */
export function FilePage({ id, canManage }: { id: string; canManage: boolean }) {
  const query = useStockFile(id);
  const { data: file, error } = query;
  useRefreshAfterSaving(file?.status === 'saving');
  if (file) return <OpenFile file={file} canManage={canManage} />;
  const missing = error instanceof ApiError && error.status === 404;
  return (
    <>
      <FilesHeader title='Stock file' here={id} />
      {missing && (
        <NothingHere title='No such file'>
          Files are listed for 90 days. Check the address, or open it from the list.
        </NothingHere>
      )}
      {error && !missing && (
        <LoadFailed what='this file' error={error} onRetry={() => void query.refetch()} />
      )}
      {!error && <ListSkeleton label='Loading the file' />}
    </>
  );
}

function titleOf(file: StockFile): string {
  if (file.status === 'saving') return 'Saving';
  return hasStarted(file) ? 'Result' : 'Check the file';
}

function OpenFile({ file, canManage }: { file: StockFile; canManage: boolean }) {
  const url = useUrlState();
  const message = fileMessage(file);
  const { change, left_out: left, look_again: look } = countsOf(file);
  return (
    <>
      <FilesHeader title={titleOf(file)} here={file.file_name} locationId={file.location.id} />
      <SaveStepper step={currentStep(file)} />
      {isWorking(file) ? (
        <FileWorking file={file} canManage={canManage} />
      ) : (
        <>
          {message && (
            <FormAlert tone={message.tone}>
              <strong>{message.title}</strong> {message.text}
            </FormAlert>
          )}
          <p className='text-muted-foreground text-sm'>For {file.location.name}</p>
          {file.counts && (
            <>
              <FileTiles file={file} />
              {file.status === 'checked' && change > 0 && left + look > 0 && (
                <p className='text-sm'>
                  {left > 0
                    ? 'You can save the good rows now and correct the others in the error file.'
                    : 'Look at the unusual numbers before you save.'}
                </p>
              )}
              <FileRows file={file} url={url} />
            </>
          )}
          {canManage && <FileActions file={file} />}
          <FileInfo file={file} />
        </>
      )}
    </>
  );
}
