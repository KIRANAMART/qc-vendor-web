'use client';

import { Button, buttonVariants, cn } from '@kiranamart/ui-web';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import { LoadFailed } from '@/components/load-failed';
import type { OwnLocation } from '@/features/locations/types';
import { CategoryFilter } from '../../shared/components/category-filter';
import { ListSkeleton } from '../../shared/components/list-skeleton';
import { NothingHere } from '../../shared/components/nothing-here';
import { Pager } from '../../shared/components/pager';
import { SearchBox } from '../../shared/components/search-box';
import type { UrlState } from '../../shared/hooks/use-url-state';
import { CATALOG_PATH } from '../../shared/lib/paths';
import { useListings } from '../api/use-listings';
import { useSelection } from '../hooks/use-selection';
import { ListingCards } from './listing-cards';
import { ListingTable } from './listing-table';
import { ProductTabs, type ProductTab } from './product-tabs';
import { SelectionBar } from './selection-bar';
import { TabNote } from './tab-note';
import { WaitingRequests } from './waiting-requests';

/** Tabs, filters and rows of one location, or of the whole city for stock in our dark stores. */
export function ProductList({
  location,
  locations,
  tab,
  url,
  canManage
}: {
  location: OwnLocation | null;
  locations: OwnLocation[];
  tab: ProductTab;
  url: UrlState;
  canManage: boolean;
}) {
  const search = url.get('q');
  const category = url.get('category');
  const status = tab === 'all' || tab === 'waiting' ? undefined : tab;
  const { data, error, refetch, isPlaceholderData } = useListings(
    {
      ...(location && { location_id: location.id }),
      ...(search && { search }),
      ...(category && { category_id: category }),
      ...(status && { status }),
      ...(tab !== 'waiting' && url.page > 1 && { page: url.page })
    },
    true
  );
  const listings = data?.data ?? [];
  const selection = useSelection(listings);
  const meta = data?.meta;
  const filtered = search !== '' || category !== '';
  const empty = meta !== undefined && meta.status_counts.all === 0 && !filtered;

  if (empty && meta.waiting_requests === 0) {
    return (
      <NothingHere
        title={
          location && locations.length > 1 ? 'No products at this location yet' : 'No products yet'
        }
        action={canManage && <AddProductsLink />}
      >
        Pick what you sell from our catalog. Names, photos and MRP are already there, you only add
        your price and stock.
      </NothingHere>
    );
  }

  const rows = { listings, locations, canManage, selection };
  return (
    <>
      <ProductTabs
        url={url}
        current={tab}
        counts={meta && { ...meta.status_counts, waiting: meta.waiting_requests }}
      />
      {tab === 'waiting' ? (
        <WaitingRequests />
      ) : (
        <>
          {status && meta && <TabNote status={status} count={meta.status_counts[status]} />}
          {selection.selected.length > 0 ? (
            <SelectionBar selection={selection} locations={locations} />
          ) : (
            !empty && (
              <div className='flex flex-col gap-2 md:flex-row'>
                <SearchBox
                  label='Search name, size or barcode'
                  value={search}
                  onSearch={(q) => url.replace({ q })}
                />
                <CategoryFilter value={category} onChange={(id) => url.replace({ category: id })} />
              </div>
            )
          )}
          {!data && error && (
            <LoadFailed what='your products' error={error} onRetry={() => void refetch()} />
          )}
          {!data && !error && <ListSkeleton label='Loading your products' />}
          {data && listings.length === 0 && (
            <NothingHere
              title={filtered ? 'No products match' : 'No products here'}
              action={
                filtered && (
                  <Button
                    variant='outline'
                    size='lg'
                    onClick={() => url.replace({ q: null, category: null })}
                  >
                    Clear filters
                  </Button>
                )
              }
            >
              {filtered
                ? 'Try another name or clear the filters.'
                : 'Look in the other tabs for the rest of your products.'}
            </NothingHere>
          )}
          {data && listings.length > 0 && (
            <div className={cn('flex flex-col gap-4', isPlaceholderData && 'opacity-60')}>
              <div className='hidden rounded-xl border md:block'>
                <ListingTable {...rows} />
              </div>
              <div className='md:hidden'>
                <ListingCards {...rows} />
              </div>
              <Pager
                meta={data.meta}
                noun='product'
                onPage={(page) => url.push({ page: page > 1 ? String(page) : null })}
              />
            </div>
          )}
        </>
      )}
    </>
  );
}

export function AddProductsLink() {
  return (
    <Link
      href={CATALOG_PATH}
      className={buttonVariants({ size: 'lg', className: 'w-full sm:w-auto' })}
    >
      <Plus aria-hidden='true' />
      Add products
    </Link>
  );
}
