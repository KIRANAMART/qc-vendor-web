import { formatPaise } from '../../shared/lib/money';
import type { Listing } from '../../types';

/** The vendor's price with the printed MRP under it. */
export function PriceText({ listing }: { listing: Listing }) {
  const { price_paise, pack_size } = listing;
  return (
    <span className='flex flex-row items-baseline gap-2 tabular-nums md:flex-col md:gap-0'>
      {price_paise === null ? 'Not set' : formatPaise(price_paise)}
      {pack_size.mrp_paise !== null && (
        <span className='text-muted-foreground text-xs'>
          MRP {formatPaise(pack_size.mrp_paise)}
        </span>
      )}
    </span>
  );
}
