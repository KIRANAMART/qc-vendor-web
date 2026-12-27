'use client';

import { buttonVariants, cn } from '@kiranamart/ui-web';
import Link from 'next/link';
import { LoadFailed } from '@/components/load-failed';
import { PageHeader } from '@/components/page-header';
import { useLocationList } from '@/features/locations/api/use-location-list';
import { useOwnProfile } from '@/features/profile/api/use-own-profile';
import { ListSkeleton } from '../../shared/components/list-skeleton';
import { NoLocation } from '../../shared/components/no-location';
import { useUrlState } from '../../shared/hooks/use-url-state';
import { REQUESTS_PATH } from '../../shared/lib/paths';
import { usePickedLocation } from '../hooks/use-picked-location';
import { LocationBar } from './location-bar';
import { LocationOffNote } from './location-off-note';
import { AddProductsLink, ProductList } from './product-list';
import { tabOf } from './product-tabs';

/** /products (CAT-W4.1): one location at a time, one row per pack size. */
export function MyProducts({
  canManage,
  canAddLocation
}: {
  canManage: boolean;
  canAddLocation: boolean;
}) {
  const url = useUrlState();
  const profile = useOwnProfile();
  const locationList = useLocationList();
  const locations = locationList.data?.data ?? [];
  const { picked, pick } = usePickedLocation(locations, url);

  const ready = profile.data !== undefined && locationList.data !== undefined;
  const dark = profile.data?.delivery_mode === 'dark_store_stock';
  const failed = [profile, locationList].find(({ error, data }) => error && !data);
  const noLocation = ready && !dark && !picked;
  const tab = tabOf(url.get('status'));

  return (
    <>
      <PageHeader
        title='Products'
        actions={
          noLocation ? null : (
            <div className='flex flex-col-reverse gap-2 sm:flex-row'>
              <Link
                href={REQUESTS_PATH}
                className={cn(buttonVariants({ variant: 'outline', size: 'lg' }))}
              >
                My requests
              </Link>
              {canManage && <AddProductsLink />}
            </div>
          )
        }
      />
      {!ready && failed && (
        <LoadFailed
          what='your products'
          error={failed.error}
          onRetry={() => void failed.refetch()}
        />
      )}
      {!ready && !failed && <ListSkeleton label='Loading your products' />}
      {noLocation && <NoLocation canAddLocation={canAddLocation} />}
      {ready && dark && (
        <>
          <p className='text-muted-foreground max-w-2xl text-sm'>
            Your stock is in our dark stores. You choose the products and prices here, our team
            counts the stock when it arrives.
          </p>
          <ProductList location={null} locations={[]} tab={tab} url={url} canManage={canManage} />
        </>
      )}
      {ready && !dark && picked && (
        <>
          {locations.length > 1 && (
            <LocationBar locations={locations} picked={picked} onPick={pick} />
          )}
          {tab !== 'waiting' && <LocationOffNote location={picked} />}
          {/* A new list per location: ticks and what is typed belong to the old one. */}
          <ProductList
            key={picked.id}
            location={picked}
            locations={locations}
            tab={tab}
            url={url}
            canManage={canManage}
          />
        </>
      )}
    </>
  );
}
