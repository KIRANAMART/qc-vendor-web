'use client';

import { LoadFailed } from '@/components/load-failed';
import { PageHeader } from '@/components/page-header';
import { AddProductsLink } from '@/features/listings/my-products/components/product-list';
import { usePickedLocation } from '@/features/listings/my-products/hooks/use-picked-location';
import { ListSkeleton } from '@/features/listings/shared/components/list-skeleton';
import { NoLocation } from '@/features/listings/shared/components/no-location';
import { useUrlState } from '@/features/listings/shared/hooks/use-url-state';
import { useLocationList } from '@/features/locations/api/use-location-list';
import { useOwnProfile } from '@/features/profile/api/use-own-profile';
import { PriceList } from './price-list';

/** /prices (PRC-W1.5): one location at a time, one row per pack size, changed right in the list. */
export function MyPrices({
  canManage,
  canAddProducts,
  canAddLocation
}: {
  canManage: boolean;
  canAddProducts: boolean;
  canAddLocation: boolean;
}) {
  const url = useUrlState();
  const profile = useOwnProfile();
  const locationList = useLocationList();
  const locations = locationList.data?.data ?? [];
  const { picked, pick } = usePickedLocation(locations, url, { listing: null, status: null });

  const ready = profile.data !== undefined && locationList.data !== undefined;
  const dark = profile.data?.delivery_mode === 'dark_store_stock';
  const failed = [profile, locationList].find(({ error, data }) => error && !data);
  const noLocation = ready && !dark && !picked;
  const shared = { url, canManage, onPick: pick };

  return (
    <>
      <PageHeader title='Prices' actions={!noLocation && canAddProducts && <AddProductsLink />} />
      {!ready && failed && (
        <LoadFailed what='your prices' error={failed.error} onRetry={() => void failed.refetch()} />
      )}
      {!ready && !failed && <ListSkeleton label='Loading your prices' />}
      {noLocation && <NoLocation canAddLocation={canAddLocation} />}
      {ready && dark && (
        <>
          <p className='text-muted-foreground max-w-2xl text-sm'>
            Your stock is in our dark stores, so one price counts for the whole city.
          </p>
          <PriceList location={null} locations={[]} {...shared} />
        </>
      )}
      {ready && !dark && picked && (
        // A new list per location: what is typed belongs to the old one.
        <PriceList key={picked.id} location={picked} locations={locations} {...shared} />
      )}
    </>
  );
}
