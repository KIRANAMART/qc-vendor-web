import { formatPaise } from '@/features/listings/shared/lib/money';
import type { VendorPrice } from '../types';
import { rupees } from './rupees';

type Limits = Pick<VendorPrice, 'mrp_paise' | 'lowest_price_paise' | 'brand'>;

/** A selling price for this product. The backend checks the same rules again. */
export const priceSchema = ({ mrp_paise, lowest_price_paise }: Limits) =>
  rupees('Enter an amount above 0, like 36.00').superRefine((paise, context) => {
    if (mrp_paise !== null && paise > mrp_paise) {
      context.addIssue({
        code: 'custom',
        params: { aboveMrp: true },
        message: `More than the MRP of ${formatPaise(mrp_paise)}.`
      });
    } else if (lowest_price_paise !== null && paise < lowest_price_paise) {
      context.addIssue({
        code: 'custom',
        message: `Too low. The lowest price allowed is ${formatPaise(lowest_price_paise)}.`
      });
    }
  });

export type ReadPrice =
  | { paise: number; problem?: undefined }
  | { paise?: undefined; problem: string; aboveMrp: boolean };

export function readPrice(text: string, limits: Limits): ReadPrice {
  const result = priceSchema(limits).safeParse(text);
  if (result.success) return { paise: result.data };
  const issue = result.error.issues[0]!;
  return {
    problem: issue.message,
    aboveMrp: issue.code === 'custom' && issue.params?.aboveMrp === true
  };
}
