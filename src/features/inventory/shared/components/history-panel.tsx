'use client';

import { Button, SheetFooter, Skeleton, cn } from '@kiranamart/ui-web';
import { LoadFailed } from '@/components/load-failed';
import type { StockMovement } from '../../types';
import { formatDateTime } from '@/lib/format';
import { useStockHistory } from '../api/use-stock-history';
import { movementTitle, signed } from '../lib/movements';
import { pieces } from '../lib/names';
import { PanelItem, StockPanel, type StockPanelProps } from './stock-panel';

const whoText = ({ number, file_name, by_name, store_name, at }: StockMovement) =>
  [number ?? by_name ?? 'KiranaMart', file_name, number && by_name, store_name, formatDateTime(at)]
    .filter(Boolean)
    .join(' · ');

/** ?history=: every change of the number, newest first. Nothing can be changed here. */
export function HistoryPanel({
  place,
  storeId = '',
  ...panel
}: StockPanelProps & {
  /** Only this dark store of ours. */
  storeId?: string;
}) {
  const history = useStockHistory(panel.listingId, storeId);
  const changes = history.data?.pages.flatMap(({ data }) => data);
  return (
    <StockPanel
      title='Stock history'
      description='Every change of the number, newest first.'
      {...panel}
    >
      {(item) => (
        <>
          <div className='flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 pb-4 text-sm'>
            <PanelItem item={item} place={place} />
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
            {changes?.length === 0 && <p>Nothing changed yet.</p>}
            {changes && changes.length > 0 && (
              <ol aria-label='Stock changes' className='flex flex-col divide-y border-y'>
                {changes.map((change) => (
                  <li key={change.id} className='flex gap-3 py-3'>
                    <span
                      className={cn(
                        'w-12 shrink-0 text-base font-semibold tabular-nums',
                        change.pieces < 0 ? 'text-destructive' : 'text-primary'
                      )}
                    >
                      {signed(change.pieces)}
                    </span>
                    <span className='flex min-w-0 flex-1 flex-col'>
                      <strong>{movementTitle(change)}</strong>
                      <span className='text-muted-foreground text-xs wrap-anywhere'>
                        {whoText(change)}
                      </span>
                    </span>
                    <span className='whitespace-nowrap tabular-nums'>
                      {pieces(change.on_hand_after)} left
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
            <Button variant='outline' size='lg' className='h-11' onClick={panel.onClose}>
              Close
            </Button>
          </SheetFooter>
        </>
      )}
    </StockPanel>
  );
}
