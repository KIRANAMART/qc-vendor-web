import { firstName, formatDayMonth } from '@/lib/format';
import type { Listing, ListingStatus } from '../../types';

export const STATUS_LABELS: Record<ListingStatus, string> = {
  live: 'Live',
  paused: 'Paused',
  to_finish: 'To finish',
  stopped: 'Stopped by us'
};

const STOPPED: Partial<Record<NonNullable<Listing['stopped_because']>, string>> = {
  product_group: 'You are not registered for it any more',
  drug_licence: 'Your drug licence has ended'
};

const MISSING = { both: 'Needs price and stock', price: 'Needs price', stock: 'Needs stock' };

type Row = Pick<
  Listing,
  'status' | 'paused' | 'stopped_because' | 'price_paise' | 'stock' | 'out_of_stock'
>;

/** The line under the badge: who paused it, what is missing, or why we stopped it. */
export function statusNote(listing: Row): string | null {
  switch (listing.status) {
    case 'live':
      return listing.out_of_stock ? 'Out of stock' : null;
    case 'paused':
      return pausedText(listing);
    case 'to_finish': {
      const missing =
        listing.price_paise !== null ? 'stock' : listing.stock !== null ? 'price' : 'both';
      return listing.paused ? `${MISSING[missing]}, and is paused` : MISSING[missing];
    }
    case 'stopped':
      return (
        (listing.stopped_because && STOPPED[listing.stopped_because]) ??
        'Not sold on KiranaMart now'
      );
  }
}

function pausedText({ paused }: Pick<Row, 'paused'>): string | null {
  if (!paused) return null;
  const by = paused.by_you ? 'you' : firstName(paused.by_name);
  return by ? `By ${by}, ${formatDayMonth(paused.at)}` : `On ${formatDayMonth(paused.at)}`;
}
