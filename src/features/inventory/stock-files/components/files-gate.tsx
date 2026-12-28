'use client';

import { buttonVariants } from '@kiranamart/ui-web';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { LoadFailed } from '@/components/load-failed';
import { ListSkeleton } from '@/features/listings/shared/components/list-skeleton';
import { NoLocation } from '@/features/listings/shared/components/no-location';
import { NothingHere } from '@/features/listings/shared/components/nothing-here';
import type { OwnLocation } from '@/features/locations/types';
import type { useStockPlace } from '../../shared/hooks/use-stock-place';
import { STOCK_PATH } from '../../shared/lib/paths';

/** Files are for vendors who count at their own locations. */
export function FilesGate({
  place,
  canAddLocation,
  children
}: {
  place: ReturnType<typeof useStockPlace>;
  canAddLocation: boolean;
  children: (location: OwnLocation) => ReactNode;
}) {
  const { picked, ready, dark, noLocation, failed } = place;
  if (failed) {
    return (
      <LoadFailed
        what='your locations'
        error={failed.error}
        onRetry={() => void failed.refetch()}
      />
    );
  }
  if (!ready) return <ListSkeleton label='Loading your locations' />;
  if (dark) {
    return (
      <NothingHere
        title='Our team counts your stock'
        action={
          <Link href={STOCK_PATH} className={buttonVariants({ size: 'lg' })}>
            Go to stock
          </Link>
        }
      >
        Your goods are in our dark stores, so there is no stock file to upload.
      </NothingHere>
    );
  }
  if (noLocation || !picked) return <NoLocation canAddLocation={canAddLocation} />;
  return children(picked);
}
