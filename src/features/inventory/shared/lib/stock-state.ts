import { formatDayMonth, formatTime, indiaDay } from '@/lib/format';
import type { StockItem, StockStatus } from '../../types';

export const STATUS_LABELS: Record<StockStatus, string> = {
  stopped: 'Stopped by us',
  not_counted: 'Not counted',
  paused: 'Paused',
  sold_out: 'Sold out',
  out: 'Out of stock',
  low: 'Low',
  in_stock: 'In stock'
};

export const STATUS_TONES = {
  stopped: 'destructive',
  not_counted: 'warning',
  paused: 'secondary',
  sold_out: 'destructive',
  out: 'destructive',
  low: 'warning',
  in_stock: 'success'
} as const satisfies Record<StockStatus, string>;

/** "10:12" today, else "27 Dec, 10:12". */
export const shortWhen = (iso: string) =>
  indiaDay(0, new Date(iso)) === indiaDay()
    ? formatTime(iso)
    : `${formatDayMonth(iso)}, ${formatTime(iso)}`;

/** What the badge alone does not say. */
export function statusNote(item: StockItem): string | null {
  const { status, sold_out: soldOut, on_hand: onHand, reserved } = item;
  if (status === 'stopped') return onHand === null ? null : 'Number is kept';
  if (status === 'paused') return 'In Products';
  if (status === 'sold_out' && soldOut) {
    return `Marked by ${soldOut.by_name ?? 'KiranaMart'}, ${shortWhen(soldOut.at)}`;
  }
  if (status === 'out' && reserved > 0) {
    return onHand === 1 ? 'The last one is in an order' : `All ${onHand} are in orders`;
  }
  return null;
}

/** The number of these can't be typed: we took the product off sale. */
export const isStopped = ({ status }: Pick<StockItem, 'status'>) => status === 'stopped';

/** The switch: with nothing to sell there is nothing to switch, except a mark to take away. */
export const canSwitch = (item: StockItem) =>
  !isStopped(item) &&
  item.on_hand !== null &&
  (item.sold_out !== null || item.on_hand - item.reserved > 0);
