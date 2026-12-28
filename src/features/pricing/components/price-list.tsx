'use client';

import { Button, buttonVariants, cn } from '@kiranamart/ui-web';
import Link from 'next/link';
import { useState } from 'react';
import { DiscardDialog } from '@/components/discard-dialog';
import { LoadFailed } from '@/components/load-failed';
import { FormAlert } from '@/features/auth/components/form-alert';
import { LocationBar } from '@/features/listings/my-products/components/location-bar';
import { CategoryFilter } from '@/features/listings/shared/components/category-filter';
import { ListSkeleton } from '@/features/listings/shared/components/list-skeleton';
import { ListTabs } from '@/features/listings/shared/components/list-tabs';
import { NothingHere } from '@/features/listings/shared/components/nothing-here';
import { Pager } from '@/features/listings/shared/components/pager';
import { SearchBox } from '@/features/listings/shared/components/search-box';
import type { UrlState } from '@/features/listings/shared/hooks/use-url-state';
import { plural } from '@/features/listings/shared/lib/names';
import { CATALOG_PATH } from '@/features/listings/shared/lib/paths';
import type { OwnLocation } from '@/features/locations/types';
import { NOT_COUNTED_PATH } from '@/features/inventory/shared/lib/paths';
import { useLeaveGuard } from '@/lib/forms/use-leave-guard';
import { usePriceList } from '../api/use-price-list';
import { usePriceEdits } from '../hooks/use-price-edits';
import { priceName } from '../lib/names';
import { PRICES_PATH } from '../lib/paths';
import type { VendorPrice } from '../types';
import { CopyPriceDialog } from './copy-price-dialog';
import { HistoryPanel } from './history-panel';
import { MrpPanel } from './mrp-panel';
import { NewsList } from './news-list';
import { OneProductChip } from './one-product-chip';
import { PriceCards } from './price-cards';
import { PriceTable } from './price-table';
import { SaveBar } from './save-bar';
import { SaveResult } from './save-result';
import { UnusualDialog } from './unusual-dialog';

const CLOSED = { mrp: null, history: null };
const NO_FILTER = { q: null, category: null, listing: null };

/** Tabs, filters and rows of one location, or of the whole city for stock in our dark stores. */
export function PriceList({
  location,
  locations,
  onPick,
  url,
  canManage
}: {
  location: OwnLocation | null;
  locations: OwnLocation[];
  onPick: (locationId: string) => void;
  url: UrlState;
  canManage: boolean;
}) {
  const [search, category, listing] = [url.get('q'), url.get('category'), url.get('listing')];
  const onlyMissing = url.get('status') === 'no_price' && !listing;
  const list = usePriceList({
    ...(location && { location_id: location.id }),
    ...(listing
      ? { listing_id: listing }
      : {
          ...(search && { search }),
          ...(category && { category_id: category }),
          ...(onlyMissing && { status: 'no_price' }),
          ...(url.page > 1 && { page: url.page })
        })
  });
  const { data, error } = list;
  const prices = data?.data ?? [];
  const edits = usePriceEdits(data?.data);
  const [copying, setCopying] = useState<VendorPrice | null>(null);
  const [nextLocation, setNextLocation] = useState<string | null>(null);
  const guard = useLeaveGuard(edits.dirty, '/', staysHere);

  const counts = data?.meta.status_counts;
  const filtered = search !== '' || category !== '' || listing !== '';
  const nothing = counts?.all === 0 && !filtered;
  const { keepPage } = url;
  const openMrp = (id: string) => url.push({ ...CLOSED, mrp: id, ...keepPage });
  const closePanel = () => url.replace({ ...CLOSED, ...keepPage });
  const rows = {
    prices,
    edits,
    canManage,
    canCopy: locations.length > 1,
    onCopy: setCopying,
    onAskMrp: openMrp,
    onHistory: (id: string) => url.push({ ...CLOSED, history: id, ...keepPage })
  };
  const notSaved = `${plural(edits.changed.length + edits.wrong.length, 'changed price')} will be lost.`;

  return (
    <>
      {location && locations.length > 1 && (
        <LocationBar
          locations={locations}
          picked={location}
          onPick={(id) => (edits.dirty ? setNextLocation(id) : onPick(id))}
        />
      )}
      <SaveResult edits={edits} />
      {nothing ? (
        <NothingHere
          title={
            location && locations.length > 1
              ? 'No products at this location yet'
              : 'No products yet'
          }
          action={
            canManage && (
              <Link href={CATALOG_PATH} className={buttonVariants({ size: 'lg' })}>
                Add products
              </Link>
            )
          }
        >
          First pick what you sell, then set your prices here.
        </NothingHere>
      ) : (
        <>
          <NewsList prices={prices} onAskMrp={canManage ? openMrp : undefined} />
          {listing ? (
            <OneProductChip
              name={prices[0] ? priceName(prices[0]) : 'One product'}
              onAll={() => url.replace({ listing: null })}
            />
          ) : (
            <>
              <ListTabs
                label='Prices'
                current={onlyMissing ? 'no_price' : 'all'}
                tabs={[
                  {
                    value: 'all',
                    label: 'All',
                    href: url.hrefWith({ ...CLOSED, status: null }),
                    count: counts?.all
                  },
                  {
                    value: 'no_price',
                    label: 'No price',
                    href: url.hrefWith({ ...CLOSED, status: 'no_price' }),
                    count: counts?.no_price
                  }
                ]}
              />
              {onlyMissing && prices.length > 0 && (
                <FormAlert tone='info'>
                  <strong>Set your price, then count the stock.</strong> A product goes on sale by
                  itself when it has both.
                </FormAlert>
              )}
              <div className='flex flex-col gap-2 md:flex-row'>
                <SearchBox
                  label='Search name, size or barcode'
                  value={search}
                  onSearch={(q) => url.replace({ q })}
                />
                <CategoryFilter value={category} onChange={(id) => url.replace({ category: id })} />
              </div>
            </>
          )}
          {!data && error && (
            <LoadFailed what='your prices' error={error} onRetry={() => void list.refetch()} />
          )}
          {!data && !error && <ListSkeleton label='Loading your prices' />}
          {data && prices.length === 0 && (
            <NothingHere
              title={filtered ? 'No products match' : 'Every product has a price'}
              action={
                filtered ? (
                  <Button variant='outline' size='lg' onClick={() => url.replace(NO_FILTER)}>
                    Clear filters
                  </Button>
                ) : (
                  <Link
                    href={NOT_COUNTED_PATH}
                    className={cn(buttonVariants({ variant: 'outline', size: 'lg' }))}
                  >
                    Count the stock
                  </Link>
                )
              }
            >
              {filtered
                ? 'Try another name or clear the filters.'
                : 'New products show up here until you set their price.'}
            </NothingHere>
          )}
          {data && prices.length > 0 && (
            <div className={cn('flex flex-col gap-4', list.isPlaceholderData && 'opacity-60')}>
              <div className='hidden rounded-xl border md:block'>
                <PriceTable {...rows} />
              </div>
              <div className='md:hidden'>
                <PriceCards {...rows} />
              </div>
              <Pager
                meta={data.meta}
                noun='product'
                onPage={(page) => url.push({ page: page > 1 ? String(page) : null })}
              />
            </div>
          )}
          <SaveBar
            edits={edits}
            shown={prices}
            onShow={({ listing_id }) => url.push({ ...NO_FILTER, listing: listing_id })}
          />
        </>
      )}
      {edits.question && (
        <UnusualDialog
          unusual={edits.question}
          total={edits.batchSize}
          pending={edits.pending}
          onConfirm={edits.confirm}
          onClose={edits.closeQuestion}
        />
      )}
      {copying && copying.price_paise !== null && (
        <CopyPriceDialog
          price={{ ...copying, price_paise: copying.price_paise }}
          locations={locations}
          onClose={() => setCopying(null)}
        />
      )}
      {url.get('mrp') && canManage && (
        <MrpPanel
          listingId={url.get('mrp')}
          known={edits.known(url.get('mrp'))}
          onClose={closePanel}
        />
      )}
      {url.get('history') && (
        <HistoryPanel
          listingId={url.get('history')}
          known={edits.known(url.get('history'))}
          placeOf={(id) => locations.find((place) => place.id === id)?.name}
          onClose={closePanel}
        />
      )}
      <DiscardDialog
        open={guard.asking || nextLocation !== null}
        onOpenChange={() => {
          guard.stay();
          setNextLocation(null);
        }}
        onDiscard={() => {
          if (nextLocation === null) guard.leave();
          else onPick(nextLocation);
        }}
        description={notSaved}
      />
    </>
  );
}

/** Tabs and pages of the same location keep what is typed. */
const staysHere = (target: URL) =>
  target.pathname === PRICES_PATH &&
  target.searchParams.get('location') ===
    new URL(window.location.href).searchParams.get('location');
