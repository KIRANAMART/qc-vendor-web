import { formatPaise } from '@/features/listings/shared/lib/money';
import { readPrice } from '../schemas/price';
import type { VendorPrice } from '../types';
import { inBox, percentOff } from './price-math';

/** What the vendor typed for one listing, and why the server refused it. */
export interface PriceEdit {
  text: string;
  /** Set by the answer of a save; typing again takes it away. */
  refused?: { message: string; /** The same price can be sent again. */ again: boolean };
}

export type RowState =
  | { kind: 'same' }
  | { kind: 'changed'; paise: number; note?: string }
  | { kind: 'wrong'; message: string; aboveMrp: boolean };

/** Undone by hand: an empty box or the old price counts as not changed. */
export function rowState(price: VendorPrice, edit: PriceEdit | undefined): RowState {
  if (!edit || edit.text.trim() === '' || edit.text.trim() === inBox(price.price_paise)) {
    return { kind: 'same' };
  }
  const read = readPrice(edit.text, price);
  if (read.problem !== undefined) {
    return { kind: 'wrong', message: read.problem, aboveMrp: read.aboveMrp };
  }
  if (edit.refused && !edit.refused.again) {
    return { kind: 'wrong', message: edit.refused.message, aboveMrp: false };
  }
  if (read.paise === price.price_paise) return { kind: 'same' };
  return { kind: 'changed', paise: read.paise, note: edit.refused?.message };
}

const offText = (paise: number, mrp: number | null) => {
  const percent = percentOff(paise, mrp);
  if (percent > 0) return `${percent}% off`;
  return paise === mrp ? 'at MRP' : 'below MRP';
};

/** The small line next to the price box. */
export function rowText(price: VendorPrice, state: RowState): string {
  if (state.kind === 'wrong') return state.message;
  if (state.kind === 'changed') {
    const now = offText(state.paise, price.mrp_paise);
    return price.price_paise === null
      ? `New, ${now}`
      : `Was ${formatPaise(price.price_paise)}, now ${now}`;
  }
  if (price.mrp_paise === null) return 'We add the MRP first';
  if (price.price_paise === null) return 'Not on sale without a price';
  if (price.mrp_only) return 'Sold at MRP only';
  const { price_paise: paise, mrp_paise: mrp } = price;
  if (paise === mrp) return 'At MRP';
  return (price.percent_off ?? 0) > 0 ? `${price.percent_off}% off MRP` : 'Less than 1% off MRP';
}

/** The price of these can't be typed: the brand allows only the MRP, or we have no MRP yet. */
export const isLocked = ({ mrp_only, mrp_paise }: VendorPrice) => mrp_only || mrp_paise === null;
