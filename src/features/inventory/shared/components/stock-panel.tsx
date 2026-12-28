'use client';

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  Skeleton
} from '@kiranamart/ui-web';
import type { ReactNode } from 'react';
import { LoadFailed } from '@/components/load-failed';
import { ProductPicture } from '@/features/listings/shared/components/product-picture';
import type { StockItem } from '../../types';
import { useStockItem } from '../api/use-stock-item';
import { itemName, pieces } from '../lib/names';

export interface StockPanelProps {
  listingId: string;
  /** The row as the list shows it, so the panel opens at once. */
  known?: StockItem;
  /** Name of the location; none for goods in our dark stores. */
  place?: string;
  onClose: () => void;
}

/** A side panel about one product. The panel is in the address, so it also opens from a link. */
export function StockPanel({
  title,
  description,
  listingId,
  known,
  onClose,
  children
}: Omit<StockPanelProps, 'place'> & {
  title: string;
  description: string;
  children: (item: StockItem) => ReactNode;
}) {
  const { data: item, error, refetch } = useStockItem(listingId, known);
  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent className='gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md'>
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
          <SheetDescription className='sr-only'>{description}</SheetDescription>
        </SheetHeader>
        {item ? (
          children(item)
        ) : (
          <div className='p-4 text-sm'>
            {error ? (
              <LoadFailed what='this product' error={error} onRetry={() => void refetch()} />
            ) : item === null ? (
              <p>You don&apos;t sell this product any more.</p>
            ) : (
              <div role='status' aria-label='Loading the product'>
                <Skeleton className='h-20 w-full' />
              </div>
            )}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

/** Picture, name and the numbers of now. */
export function PanelItem({ item, place }: { item: StockItem; place?: string }) {
  const { on_hand: onHand, reserved, to_sell: toSell, sold_out: soldOut } = item;
  return (
    <div className='flex items-center gap-3'>
      <ProductPicture src={item.image?.thumb} size='md' />
      <div className='flex flex-col gap-0.5'>
        <strong className='text-base'>{itemName(item)}</strong>
        {place && <span className='text-muted-foreground'>{place}</span>}
        <span>
          {onHand === null ? (
            'Not counted yet'
          ) : (
            <>
              {pieces(onHand)} {item.location_id === null ? 'in our stores' : 'on the shelf'} ·{' '}
              {pieces(reserved)} in orders ·{' '}
              <strong>{soldOut ? 'marked sold out' : `${pieces(toSell)} to sell`}</strong>
            </>
          )}
        </span>
      </div>
    </div>
  );
}
