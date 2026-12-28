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
import { usePrice } from '../api/use-price';
import { priceName } from '../lib/names';
import type { VendorPrice } from '../types';

/** A side panel about one product. The panel is in the address, so it also opens from a link. */
export function PricePanel({
  title,
  description,
  listingId,
  known,
  onClose,
  children
}: {
  title: string;
  description: string;
  listingId: string;
  known?: VendorPrice;
  onClose: () => void;
  children: (price: VendorPrice) => ReactNode;
}) {
  const { data: price, error, refetch } = usePrice(listingId, known);
  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent className='gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md'>
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
          <SheetDescription className='sr-only'>{description}</SheetDescription>
        </SheetHeader>
        {price ? (
          children(price)
        ) : (
          <div className='p-4 text-sm'>
            {error ? (
              <LoadFailed what='this product' error={error} onRetry={() => void refetch()} />
            ) : price === null ? (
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

export function PanelProduct({ price, note }: { price: VendorPrice; note?: string }) {
  return (
    <div className='flex items-center gap-3'>
      <ProductPicture src={price.image?.thumb} size='md' />
      <div className='flex flex-col gap-0.5'>
        <strong className='text-base'>{priceName(price)}</strong>
        {note && <span className='text-muted-foreground'>{note}</span>}
      </div>
    </div>
  );
}
