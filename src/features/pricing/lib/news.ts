import { formatPaise } from '@/features/listings/shared/lib/money';
import { priceName } from './names';
import type { VendorPrice } from '../types';

export interface PriceNews {
  /** A new decision or price is news again. */
  id: string;
  tone: 'success' | 'error' | 'warning';
  title: string;
  text: string;
  /** The vendor can send a better photo. */
  askAgain?: string;
}

/** What happened to a price without the vendor: a decision on its request, or a lower MRP. */
export function newsOf(price: VendorPrice): PriceNews | null {
  const { mrp_request: request, mrp_paise: mrp, price_paise: paise } = price;
  const name = priceName(price);
  if (request?.status === 'rejected') {
    const why = [request.reject_reason, request.message && `"${request.message}"`];
    return {
      id: `rejected-${request.id}`,
      tone: 'error',
      title: `We could not accept the new MRP for ${name}.`,
      text: why.filter(Boolean).join('. '),
      askAgain: price.listing_id
    };
  }
  if (price.mrp_went_up && mrp !== null) {
    return {
      id: `up-${price.listing_id}-${mrp}`,
      tone: 'success',
      title: `${name} has the new MRP ${formatPaise(mrp)}.`,
      text: 'Raise your price when the old packs are gone.'
    };
  }
  // Without a name it was KiranaMart: the MRP went down, and the price with it.
  if (paise !== null && price.changed_at && price.changed_by_name === null && !price.mrp_only) {
    return {
      id: `down-${price.listing_id}-${price.version}`,
      tone: 'warning',
      title: `We changed your price for ${name}.`,
      text: `It follows the MRP, because nobody may sell above it. Your price is ${formatPaise(paise)} now.`
    };
  }
  return null;
}
