'use client';

import { cn } from '@kiranamart/ui-web';
import { LoadFailed } from '@/components/load-failed';
import { ListSkeleton } from '@/features/listings/shared/components/list-skeleton';
import { NothingHere } from '@/features/listings/shared/components/nothing-here';
import { Pager } from '@/features/listings/shared/components/pager';
import type { UrlState } from '@/features/listings/shared/hooks/use-url-state';
import type { OwnLocation } from '@/features/locations/types';
import { DarkRows } from '../../shared/components/dark-rows';
import {
  CLOSED_PANELS,
  openPanel,
  StockPanels,
  type PanelName
} from '../../shared/components/stock-panels';
import type { StockItem } from '../../types';
import { useLowStock } from '../api/use-low-stock';
import { LevelsPanel } from './levels-panel';
import { LowCards } from './low-cards';
import { LowTable } from './low-table';
import { lowTabOf, LowTabs } from './low-tabs';
import { NothingLow } from './nothing-low';
import { WithoutLevelNote } from './without-level-note';

/** What has to be bought next, at one location, at all of them, or in our dark stores. */
export function LowStockList({
  url,
  locationId,
  locations,
  dark,
  canManage
}: {
  url: UrlState;
  /** Left out: everywhere. */
  locationId?: string;
  /** Empty for goods in our dark stores. */
  locations: OwnLocation[];
  dark: boolean;
  canManage: boolean;
}) {
  const tab = lowTabOf(url);
  const store = dark ? url.get('store') : '';
  const list = useLowStock({
    ...(locationId && { location_id: locationId }),
    ...(store && { store_id: store }),
    ...(tab !== 'all' && { status: tab }),
    ...(url.page > 1 && { page: url.page })
  });
  const { data, error } = list;
  const items = data?.data ?? [];
  const placeOf =
    !dark && !locationId
      ? (item: StockItem) => locations.find(({ id }) => id === item.location_id)?.name
      : undefined;
  const onOpen = (panel: PanelName, id: string) => openPanel(url, panel, id);
  const setLevels = canManage
    ? () => url.push({ ...CLOSED_PANELS, levels: '1', ...url.keepPage })
    : undefined;
  const withoutLevel = data?.meta.without_level ?? 0;
  return (
    <>
      <LowTabs url={url} counts={data?.meta.status_counts} />
      {!data && error && (
        <LoadFailed what='the low stock list' error={error} onRetry={() => void list.refetch()} />
      )}
      {!data && !error && <ListSkeleton label='Loading the low stock list' />}
      {data && items.length === 0 && tab === 'all' && (
        <NothingLow withoutLevel={withoutLevel} locationId={locationId} onSetLevels={setLevels} />
      )}
      {data && items.length === 0 && tab !== 'all' && (
        <NothingHere title={tab === 'out' ? 'Nothing is out of stock' : 'Nothing is low'}>
          Look in the other tabs for the rest.
        </NothingHere>
      )}
      {data && items.length > 0 && (
        <div className={cn('flex flex-col gap-4', list.isPlaceholderData && 'opacity-60')}>
          {dark ? (
            <DarkRows items={items} canManage={canManage} onOpen={onOpen} />
          ) : (
            <>
              <div className='hidden rounded-xl border md:block'>
                <LowTable {...{ items, canManage, placeOf, onOpen }} />
              </div>
              <div className='md:hidden'>
                <LowCards {...{ items, canManage, placeOf, onOpen }} />
              </div>
            </>
          )}
          <Pager
            meta={data.meta}
            noun='product'
            onPage={(page) => url.push({ page: page > 1 ? String(page) : null })}
          />
        </div>
      )}
      {data && <WithoutLevelNote count={withoutLevel} onSet={setLevels} />}
      {canManage && url.get('levels') !== '' && (
        <LevelsPanel
          locationId={locationId}
          placeOf={placeOf}
          onClose={() => url.replace({ levels: null, ...url.keepPage })}
        />
      )}
      <StockPanels
        url={url}
        known={(id) => items.find(({ listing_id }) => listing_id === id)}
        locations={locations}
        canManage={canManage}
      />
    </>
  );
}
