'use client';

import { cn } from '@kiranamart/ui-web';
import { LoadFailed } from '@/components/load-failed';
import { PageHeader } from '@/components/page-header';
import { ListSkeleton } from '@/features/listings/shared/components/list-skeleton';
import { Pager } from '@/features/listings/shared/components/pager';
import type { UrlState } from '@/features/listings/shared/hooks/use-url-state';
import { DarkNote } from '../../shared/components/dark-note';
import { DarkRows } from '../../shared/components/dark-rows';
import { openPanel, StockPanels } from '../../shared/components/stock-panels';
import { StockFilters } from '../../shared/components/stock-filters';
import { StoreFilter } from '../../shared/components/store-filter';
import { useStockList } from '../api/use-stock-list';
import { NothingFound } from './nothing-found';
import { StockLinks } from './stock-links';
import { StockTabs, tabOf } from './stock-tabs';

/** Goods in our dark stores: the numbers can only be read, the level is the vendor's own. */
export function DarkStock({ url, canManage }: { url: UrlState; canManage: boolean }) {
  const tab = tabOf(url);
  const listing = url.get('listing');
  const list = useStockList({
    ...(url.get('store') && { store_id: url.get('store') }),
    ...(listing && { listing_id: listing }),
    ...(url.get('q') && { search: url.get('q') }),
    ...(url.get('category') && { category_id: url.get('category') }),
    ...(tab !== 'all' && { status: tab }),
    ...(url.page > 1 && { page: url.page })
  });
  const { data, error } = list;
  const items = data?.data ?? [];
  const counts = data?.meta.status_counts;
  return (
    <>
      <PageHeader
        title='Stock'
        actions={<StockLinks lowStock={counts?.low_stock} withFile={false} />}
      />
      <DarkNote />
      <StoreFilter url={url} />
      <StockTabs url={url} counts={counts} dark />
      <StockFilters url={url} />
      {!data && error && (
        <LoadFailed what='your stock' error={error} onRetry={() => void list.refetch()} />
      )}
      {!data && !error && <ListSkeleton label='Loading your stock' />}
      {data && items.length === 0 && <NothingFound url={url} tab={tab} />}
      {data && items.length > 0 && (
        <div className={cn('flex flex-col gap-4', list.isPlaceholderData && 'opacity-60')}>
          <DarkRows
            items={items}
            canManage={canManage}
            onOpen={(panel, id) => openPanel(url, panel, id)}
          />
          <Pager
            meta={data.meta}
            noun='product'
            onPage={(page) => url.push({ page: page > 1 ? String(page) : null })}
          />
        </div>
      )}
      <StockPanels
        url={url}
        known={(id) => items.find(({ listing_id }) => listing_id === id)}
        locations={[]}
        canManage={canManage}
      />
    </>
  );
}
