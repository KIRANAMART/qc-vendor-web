'use client';

import { cn } from '@kiranamart/ui-web';
import { LoadFailed } from '@/components/load-failed';
import { ListSkeleton } from '@/features/listings/shared/components/list-skeleton';
import { NothingHere } from '@/features/listings/shared/components/nothing-here';
import { Pager } from '@/features/listings/shared/components/pager';
import type { UrlState } from '@/features/listings/shared/hooks/use-url-state';
import { useStockFileList } from '../api/use-stock-file-list';
import { FileCards } from './file-cards';
import { FileTable } from './file-table';

/** Every file of the shop, whoever sent it. */
export function FileList({ url }: { url: UrlState }) {
  const list = useStockFileList(url.page);
  const { data, error } = list;
  return (
    <section aria-labelledby='stock-files' className='flex flex-col gap-3'>
      <h2 id='stock-files' className='font-semibold'>
        Files of the last 90 days
      </h2>
      {!data && error && (
        <LoadFailed what='the files' error={error} onRetry={() => void list.refetch()} />
      )}
      {!data && !error && <ListSkeleton label='Loading the files' />}
      {data && data.data.length === 0 && (
        <NothingHere title='No files yet'>
          Files you upload are listed here with their result.
        </NothingHere>
      )}
      {data && data.data.length > 0 && (
        <div className={cn('flex flex-col gap-4', list.isPlaceholderData && 'opacity-60')}>
          <div className='hidden md:block'>
            <FileTable files={data.data} />
          </div>
          <div className='md:hidden'>
            <FileCards files={data.data} />
          </div>
          <Pager
            meta={data.meta}
            noun='file'
            onPage={(page) => url.push({ page: page > 1 ? String(page) : null })}
          />
        </div>
      )}
    </section>
  );
}
