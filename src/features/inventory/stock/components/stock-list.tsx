'use client';

import { buttonVariants, cn } from '@kiranamart/ui-web';
import Link from 'next/link';
import { useState } from 'react';
import { DiscardDialog } from '@/components/discard-dialog';
import { LoadFailed } from '@/components/load-failed';
import { PageHeader } from '@/components/page-header';
import { FormAlert } from '@/features/auth/components/form-alert';
import { LocationBar } from '@/features/listings/my-products/components/location-bar';
import { LocationOffNote } from '@/features/listings/my-products/components/location-off-note';
import { ListSkeleton } from '@/features/listings/shared/components/list-skeleton';
import { NothingHere } from '@/features/listings/shared/components/nothing-here';
import { Pager } from '@/features/listings/shared/components/pager';
import type { UrlState } from '@/features/listings/shared/hooks/use-url-state';
import { plural } from '@/features/listings/shared/lib/names';
import { CATALOG_PATH } from '@/features/listings/shared/lib/paths';
import type { OwnLocation } from '@/features/locations/types';
import { OneProductChip } from '@/features/pricing/components/one-product-chip';
import { useLeaveGuard } from '@/lib/forms/use-leave-guard';
import { openPanel, StockPanels, type PanelName } from '../../shared/components/stock-panels';
import { itemName } from '../../shared/lib/names';
import { STOCK_PATH } from '../../shared/lib/paths';
import { useStockList } from '../api/use-stock-list';
import { useCountEdits } from '../hooks/use-count-edits';
import { NothingFound } from './nothing-found';
import { SaveBar } from './save-bar';
import { SaveResult } from './save-result';
import { StockCards } from './stock-cards';
import { StockFilters } from '../../shared/components/stock-filters';
import { StockLinks } from './stock-links';
import { StockTable } from './stock-table';
import { StockTabs, tabOf } from './stock-tabs';
import { UnusualDialog } from './unusual-dialog';

/** The stock of one location: tabs, filters, and numbers that are typed right in the list. */
export function StockList({
  location,
  locations,
  onPick,
  url,
  canManage,
  canAddProducts
}: {
  location: OwnLocation;
  locations: OwnLocation[];
  onPick: (locationId: string) => void;
  url: UrlState;
  canManage: boolean;
  canAddProducts: boolean;
}) {
  const [search, category, listing] = [url.get('q'), url.get('category'), url.get('listing')];
  const tab = listing ? 'all' : tabOf(url);
  const list = useStockList({
    location_id: location.id,
    ...(listing
      ? { listing_id: listing }
      : {
          ...(search && { search }),
          ...(category && { category_id: category }),
          ...(tab !== 'all' && { status: tab }),
          ...(url.page > 1 && { page: url.page })
        })
  });
  const { data, error } = list;
  const items = data?.data ?? [];
  const edits = useCountEdits(data?.data);
  const [nextLocation, setNextLocation] = useState<string | null>(null);
  const guard = useLeaveGuard(edits.dirty, '/', staysHere);

  const counts = data?.meta.status_counts;
  const rows = {
    items,
    edits,
    canManage,
    onOpen: (panel: PanelName, id: string) => openPanel(url, panel, id)
  };

  return (
    <>
      <PageHeader
        title='Stock'
        actions={
          <StockLinks locationId={location.id} lowStock={counts?.low_stock} withFile={canManage} />
        }
      />
      {locations.length > 1 && (
        <LocationBar
          locations={locations}
          picked={location}
          onPick={(id) => (edits.dirty ? setNextLocation(id) : onPick(id))}
        />
      )}
      <LocationOffNote location={location} />
      <SaveResult edits={edits} />
      {counts?.all === 0 ? (
        <NothingHere
          title={locations.length > 1 ? 'No products at this location yet' : 'No products yet'}
          action={
            canAddProducts && (
              <Link href={CATALOG_PATH} className={buttonVariants({ size: 'lg' })}>
                Add products
              </Link>
            )
          }
        >
          First pick what you sell. Then set the price and count the stock.
        </NothingHere>
      ) : (
        <>
          {listing ? (
            <OneProductChip
              name={items[0] ? itemName(items[0]) : 'One product'}
              onAll={() => url.replace({ listing: null })}
            />
          ) : (
            <>
              <StockTabs url={url} counts={counts} />
              {tab === 'not_counted' && items.length > 0 && (
                <FormAlert tone='info'>
                  <strong>Count each product once.</strong> A product goes on sale by itself when it
                  has a price and stock.
                </FormAlert>
              )}
              <StockFilters url={url} />
            </>
          )}
          {!data && error && (
            <LoadFailed what='your stock' error={error} onRetry={() => void list.refetch()} />
          )}
          {!data && !error && <ListSkeleton label='Loading your stock' />}
          {data && items.length === 0 && <NothingFound url={url} tab={tab} />}
          {data && items.length > 0 && (
            <div className={cn('flex flex-col gap-4', list.isPlaceholderData && 'opacity-60')}>
              <div className='hidden rounded-xl border md:block'>
                <StockTable {...rows} />
              </div>
              <div className='md:hidden'>
                <StockCards {...rows} />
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
            shown={items}
            onShow={({ listing_id }) => url.push({ q: null, category: null, listing: listing_id })}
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
      <StockPanels url={url} known={edits.known} locations={locations} canManage={canManage} />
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
        description={`${plural(edits.changed.length + edits.wrong.length, 'changed number')} will be lost.`}
      />
    </>
  );
}

/** Tabs and pages of the same location keep what is typed. */
const staysHere = (target: URL) =>
  target.pathname === STOCK_PATH &&
  target.searchParams.get('location') ===
    new URL(window.location.href).searchParams.get('location');
