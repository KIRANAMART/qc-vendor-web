'use client';

import { Button, SheetFooter, Skeleton } from '@kiranamart/ui-web';
import { LoadFailed } from '@/components/load-failed';
import { formatDateTime } from '@/lib/format';
import { useReserved } from '../api/use-reserved';
import type { ReservedPieces } from '../../types';
import { pieces } from '../lib/names';
import { PanelItem, StockPanel, type StockPanelProps } from './stock-panel';

const KINDS: Record<ReservedPieces['kind'], string> = {
  order: 'Not packed yet',
  payment: 'Customer is paying',
  adjustment: 'Held by our team',
  expired_batch: 'Past its date'
};

/** ?orders=: who the pieces under "In orders" are promised to. */
export function OrdersPanel({ place, ...panel }: StockPanelProps) {
  const { data: orders, error, refetch } = useReserved(panel.listingId);
  const total = orders?.reduce((sum, order) => sum + order.pieces, 0) ?? 0;
  return (
    <StockPanel
      title='Orders with this product'
      description='Orders that hold pieces of this product.'
      {...panel}
    >
      {(item) => (
        <>
          <div className='flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 pb-4 text-sm'>
            <PanelItem item={item} place={place} />
            <p className='text-muted-foreground'>
              These pieces are promised to customers and still on your shelf. They leave your stock
              when you mark the order as packed.
            </p>
            {!orders && error && (
              <LoadFailed what='the orders' error={error} onRetry={() => void refetch()} />
            )}
            {!orders && !error && (
              <div role='status' aria-label='Loading the orders'>
                <Skeleton className='h-24 w-full' />
              </div>
            )}
            {orders?.length === 0 && <p>No open order has this product.</p>}
            {orders && orders.length > 0 && (
              <>
                <ul aria-label='Orders' className='flex flex-col divide-y border-y'>
                  {orders.map((order) => (
                    <li
                      key={`${order.kind} ${order.number}`}
                      className='flex justify-between gap-3 py-3'
                    >
                      <span className='flex min-w-0 flex-col'>
                        <span className='font-medium break-all'>{order.number}</span>
                        <span className='text-muted-foreground text-xs'>
                          {KINDS[order.kind]}, {formatDateTime(order.since)}
                        </span>
                      </span>
                      <span className='tabular-nums'>{pieces(order.pieces)}</span>
                    </li>
                  ))}
                </ul>
                <p className='flex justify-between gap-3 font-semibold'>
                  <span>In orders</span>
                  <span className='tabular-nums'>{pieces(total)}</span>
                </p>
              </>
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
