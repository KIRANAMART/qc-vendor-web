'use client';

import { Button, PriceTag, SheetFooter, Skeleton } from '@kiranamart/ui-web';
import { LoadFailed } from '@/components/load-failed';
import { formatPaise } from '@/features/listings/shared/lib/money';
import { formatDateTime } from '@/lib/format';
import { usePriceHistory } from '../api/use-price-history';
import type { PriceChange, VendorPrice } from '../types';
import { PanelProduct, PricePanel } from './price-panel';

const whoText = ({ changed_by_name, source }: PriceChange) =>
  changed_by_name ?? (source === 'mrp' ? 'KiranaMart, with the MRP' : 'KiranaMart');

/** ?history=: every price this listing had, newest first. */
export function HistoryPanel({
  listingId,
  known,
  placeOf,
  onClose
}: {
  listingId: string;
  known?: VendorPrice;
  placeOf: (locationId: string | null) => string | undefined;
  onClose: () => void;
}) {
  const history = usePriceHistory(listingId);
  const changes = history.data?.pages.flatMap(({ data }) => data);
  const lowest = history.data?.pages[0]?.meta.lowest_30_days_paise ?? null;
  return (
    <PricePanel
      title='Price history'
      description='Every price this product had, newest first.'
      listingId={listingId}
      known={known}
      onClose={onClose}
    >
      {(price) => (
        <>
          <div className='flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 pb-4 text-sm'>
            <PanelProduct price={price} note={placeOf(price.location_id)} />
            <dl className='flex gap-8'>
              <div className='flex flex-col-reverse'>
                <dt className='text-muted-foreground'>Price now</dt>
                <dd className='text-lg font-semibold'>
                  {price.price_paise === null ? 'Not set' : <PriceTag amount={price.price_paise} />}
                </dd>
              </div>
              {lowest !== null && (
                <div className='flex flex-col-reverse'>
                  <dt className='text-muted-foreground'>Lowest in the last 30 days</dt>
                  <dd className='text-lg font-semibold'>
                    <PriceTag amount={lowest} />
                  </dd>
                </div>
              )}
            </dl>
            {!changes && history.error && (
              <LoadFailed
                what='the history'
                error={history.error}
                onRetry={() => void history.refetch()}
              />
            )}
            {!changes && !history.error && (
              <div role='status' aria-label='Loading the history'>
                <Skeleton className='h-32 w-full' />
              </div>
            )}
            {changes?.length === 0 && <p>No price was set yet.</p>}
            {changes && changes.length > 0 && (
              <ol aria-label='Price changes' className='flex flex-col divide-y border-y'>
                {changes.map((change) => (
                  <li key={change.id} className='flex flex-col gap-0.5 py-3'>
                    <strong className='tabular-nums'>
                      {change.old_price_paise === null
                        ? `First price ${formatPaise(change.new_price_paise)}`
                        : `${formatPaise(change.old_price_paise)} to ${formatPaise(change.new_price_paise)}`}
                    </strong>
                    <span className='text-muted-foreground'>
                      {whoText(change)}, {formatDateTime(change.changed_at)}
                    </span>
                  </li>
                ))}
              </ol>
            )}
            {history.hasNextPage && (
              <Button
                variant='outline'
                className='self-start'
                loading={history.isFetchingNextPage}
                onClick={() => void history.fetchNextPage()}
              >
                Show older
              </Button>
            )}
          </div>
          <SheetFooter className='border-t'>
            <Button variant='outline' size='lg' className='h-11' onClick={onClose}>
              Close
            </Button>
          </SheetFooter>
        </>
      )}
    </PricePanel>
  );
}
