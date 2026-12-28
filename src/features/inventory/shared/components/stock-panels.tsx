'use client';

import type { UrlState } from '@/features/listings/shared/hooks/use-url-state';
import type { OwnLocation } from '@/features/locations/types';
import type { StockItem } from '../../types';
import { AddGoodsPanel } from './add-goods-panel';
import { HistoryPanel } from './history-panel';
import { LevelPanel } from './level-panel';
import { OrdersPanel } from './orders-panel';

/** In the address: ?add=, ?orders=, ?level= or ?history= with the listing. */
export type PanelName = 'add' | 'orders' | 'level' | 'history';
export const CLOSED_PANELS = { add: null, orders: null, level: null, history: null, levels: null };

export const openPanel = (url: UrlState, panel: PanelName, listingId: string) =>
  url.push({ ...CLOSED_PANELS, [panel]: listingId, ...url.keepPage });

/** The panel the address asks for, on the stock page and on the low stock page. */
export function StockPanels({
  url,
  known,
  locations,
  canManage
}: {
  url: UrlState;
  known: (listingId: string) => StockItem | undefined;
  /** Empty for goods in our dark stores: those can only be looked at. */
  locations: OwnLocation[];
  canManage: boolean;
}) {
  const names: PanelName[] = ['add', 'orders', 'level', 'history'];
  const panel = names.find((name) => url.get(name) !== '');
  if (!panel) return null;
  const listingId = url.get(panel);
  const item = known(listingId);
  const props = {
    listingId,
    known: item,
    place: locations.find(({ id }) => id === item?.location_id)?.name,
    onClose: () => url.replace({ ...CLOSED_PANELS, ...url.keepPage })
  };
  if (panel === 'orders') return <OrdersPanel {...props} />;
  if (panel === 'history') return <HistoryPanel {...props} storeId={url.get('store')} />;
  if (!canManage) return null;
  if (panel === 'level') return <LevelPanel {...props} canPickPlace={locations.length > 1} />;
  return locations.length > 0 ? <AddGoodsPanel {...props} /> : null;
}
