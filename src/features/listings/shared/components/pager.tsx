'use client';

import { Button } from '@kiranamart/ui-web';

export interface PageMeta {
  current_page: number;
  last_page: number;
  from: number | null;
  to: number | null;
  total: number;
}

/** "1 to 20 of 48 products", with the page buttons when there is more than one page. */
export function Pager({
  meta,
  noun,
  onPage
}: {
  meta: PageMeta;
  /** "product": one of what is listed. */
  noun: string;
  onPage: (page: number) => void;
}) {
  const { current_page: page, last_page: last, from, to, total } = meta;
  return (
    <div className='flex flex-wrap items-center justify-between gap-3 text-sm'>
      <p role='status' className='text-muted-foreground'>
        {from ?? 0} to {to ?? 0} of {total} {total === 1 ? noun : `${noun}s`}
      </p>
      {last > 1 && (
        <div className='flex gap-2'>
          <Button variant='outline' size='lg' disabled={page <= 1} onClick={() => onPage(page - 1)}>
            Previous
          </Button>
          <Button
            variant='outline'
            size='lg'
            disabled={page >= last}
            onClick={() => onPage(page + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
