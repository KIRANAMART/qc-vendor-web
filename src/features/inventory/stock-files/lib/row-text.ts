import type { StockFileRow } from '../../types';
import { pieces } from '../../shared/lib/names';

export const rowName = ({ product, sku }: StockFileRow) => product ?? (sku || 'No SKU');

export const oldText = ({ old_on_hand: old }: StockFileRow) =>
  old === null ? 'Not counted' : pieces(old);

/** "40", "Stays, marked sold out", "Stays, low at 10": everything the line changes. */
export function newTexts(row: StockFileRow): { number: string | null; more: string[] } {
  const more: string[] = [];
  if (row.sold_out === true) more.push('Marked as sold out');
  if (row.sold_out === false) more.push('On sale again');
  if (row.low_at) {
    more.push(row.low_at.to === null ? 'No low stock warning' : `Low at ${pieces(row.low_at.to)}`);
  }
  return { number: row.new_on_hand === null ? null : pieces(row.new_on_hand), more };
}

export function lookAgainText(row: StockFileRow): string | null {
  if (row.look_again === 'moved') return 'The stock changed since the download';
  if (row.look_again === 'large') {
    return `${pieces((row.new_on_hand ?? 0) - (row.old_on_hand ?? 0))} more than now`;
  }
  return row.new_on_hand === 0 ? 'Out of stock after saving' : null;
}
