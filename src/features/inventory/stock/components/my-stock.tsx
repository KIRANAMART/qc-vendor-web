'use client';

import { LoadFailed } from '@/components/load-failed';
import { PageHeader } from '@/components/page-header';
import { ListSkeleton } from '@/features/listings/shared/components/list-skeleton';
import { NoLocation } from '@/features/listings/shared/components/no-location';
import { CLOSED_PANELS } from '../../shared/components/stock-panels';
import { useStockPlace } from '../../shared/hooks/use-stock-place';
import { DarkStock } from './dark-stock';
import { StockList } from './stock-list';

/** /inventory (INV-W3.1): one location at a time, one row per pack size. */
export function MyStock({
  canManage,
  canAddProducts,
  canAddLocation
}: {
  canManage: boolean;
  canAddProducts: boolean;
  canAddLocation: boolean;
}) {
  const place = useStockPlace({ ...CLOSED_PANELS, listing: null, status: null });
  const { url, picked, locations, ready, dark, failed } = place;

  if (ready && dark) return <DarkStock url={url} canManage={canManage} />;
  if (ready && picked) {
    return (
      // A new list per location: what is typed belongs to the old one.
      <StockList
        key={picked.id}
        location={picked}
        locations={locations}
        onPick={place.pick}
        url={url}
        canManage={canManage}
        canAddProducts={canAddProducts}
      />
    );
  }
  return (
    <>
      <PageHeader title='Stock' />
      {place.noLocation && <NoLocation canAddLocation={canAddLocation} />}
      {failed && (
        <LoadFailed what='your stock' error={failed.error} onRetry={() => void failed.refetch()} />
      )}
      {!ready && !failed && <ListSkeleton label='Loading your stock' />}
    </>
  );
}
