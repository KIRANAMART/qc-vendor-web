'use client';

import { cn } from '@kiranamart/ui-web';
import { LoadFailed } from '@/components/load-failed';
import { ListSkeleton } from '@/features/listings/shared/components/list-skeleton';
import { ListTabs } from '@/features/listings/shared/components/list-tabs';
import { Pager } from '@/features/listings/shared/components/pager';
import type { UrlState } from '@/features/listings/shared/hooks/use-url-state';
import type { StockFile } from '../../types';
import { useStockFileRows } from '../api/use-stock-file-rows';
import { hasStarted } from '../lib/file-state';
import { FILE_TAB_LABELS, fileTabOf, fileTabs, type FileTab } from '../lib/file-tabs';
import { ChangeRows } from './change-rows';
import { ProblemRows } from './problem-rows';

const EMPTY: Record<FileTab, string> = {
  problems: 'No row has a problem.',
  look_again: 'Nothing looks unusual.',
  changes: 'The file changes nothing.'
};

export function FileRows({ file, url }: { file: StockFile; url: UrlState }) {
  const tab = fileTabOf(url, file);
  const list = useStockFileRows(file, tab, url.page);
  const { data, error } = list;
  return (
    <>
      <ListTabs
        label='Rows of the file'
        current={tab}
        tabs={fileTabs(file).map(({ value, count }) => ({
          value,
          label: FILE_TAB_LABELS[value],
          href: url.hrefWith({ tab: value }),
          count
        }))}
      />
      {!data && error && (
        <LoadFailed what='the rows' error={error} onRetry={() => void list.refetch()} />
      )}
      {!data && !error && <ListSkeleton label='Loading the rows' />}
      {data && data.data.length === 0 && (
        <p className='text-muted-foreground py-4 text-sm'>{EMPTY[tab]}</p>
      )}
      {data && data.data.length > 0 && (
        <div className={cn('flex flex-col gap-4', list.isPlaceholderData && 'opacity-60')}>
          {tab === 'problems' ? (
            <ProblemRows rows={data.data} />
          ) : (
            <ChangeRows rows={data.data} started={hasStarted(file)} />
          )}
          <Pager
            meta={data.meta}
            noun='row'
            onPage={(page) => url.push({ page: page > 1 ? String(page) : null })}
          />
        </div>
      )}
    </>
  );
}
