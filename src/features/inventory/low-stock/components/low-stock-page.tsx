'use client';

import { Breadcrumbs } from '@/components/breadcrumbs';
import { LoadFailed } from '@/components/load-failed';
import { PageHeader } from '@/components/page-header';
import { ListSkeleton } from '@/features/listings/shared/components/list-skeleton';
import { NoLocation } from '@/features/listings/shared/components/no-location';
import { DarkNote } from '../../shared/components/dark-note';
import { ALL_PLACES, PlaceSelect } from '../../shared/components/place-select';
import { CLOSED_PANELS } from '../../shared/components/stock-panels';
import { StoreFilter } from '../../shared/components/store-filter';
import { useStockPlace } from '../../shared/hooks/use-stock-place';
import { atLocation, STOCK_PATH } from '../../shared/lib/paths';
import { LowStockList } from './low-stock-list';

/** /inventory/low-stock (INV-W3.3). */
export function LowStockPage({
  canManage,
  canAddLocation
}: {
  canManage: boolean;
  canAddLocation: boolean;
}) {
  const place = useStockPlace({ ...CLOSED_PANELS, status: null });
  const { url, picked, locations, ready, dark, failed } = place;
  const everywhere = url.get('location') === ALL_PLACES && locations.length > 1;
  const back = atLocation(STOCK_PATH, everywhere || dark ? null : picked?.id);
  return (
    <>
      <PageHeader
        title='Low stock'
        breadcrumbs={
          <Breadcrumbs items={[{ label: 'Inventory', href: back }, { label: 'Low stock' }]} />
        }
      />
      {place.noLocation && <NoLocation canAddLocation={canAddLocation} />}
      {failed && (
        <LoadFailed
          what='the low stock list'
          error={failed.error}
          onRetry={() => void failed.refetch()}
        />
      )}
      {!ready && !failed && <ListSkeleton label='Loading the low stock list' />}
      {ready && dark && (
        <>
          <DarkNote />
          <StoreFilter url={url} />
          <LowStockList url={url} locations={[]} dark canManage={canManage} />
        </>
      )}
      {ready && !dark && picked && (
        <>
          {locations.length > 1 && (
            <PlaceSelect
              withAll
              locations={locations}
              value={everywhere ? ALL_PLACES : picked.id}
              onPick={(id) =>
                id === ALL_PLACES
                  ? url.replace({ ...CLOSED_PANELS, status: null, location: ALL_PLACES })
                  : place.pick(id)
              }
            />
          )}
          <LowStockList
            url={url}
            locationId={everywhere ? undefined : picked.id}
            locations={locations}
            dark={false}
            canManage={canManage}
          />
        </>
      )}
    </>
  );
}
