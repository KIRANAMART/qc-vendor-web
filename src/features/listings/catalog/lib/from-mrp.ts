import { formatPaise } from '../../shared/lib/money';
import type { CatalogProduct } from '../../types';

/** "MRP from ₹58.00", "MRP ₹58.00" with one size. */
export function fromMrpText({ pack_sizes }: Pick<CatalogProduct, 'pack_sizes'>): string {
  const prices = pack_sizes.flatMap(({ mrp_paise }) => (mrp_paise === null ? [] : [mrp_paise]));
  if (prices.length === 0) return '';
  return `MRP ${prices.length > 1 ? 'from ' : ''}${formatPaise(Math.min(...prices))}`;
}
