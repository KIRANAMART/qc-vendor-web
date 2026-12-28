import { z } from 'zod';
import { toPaise } from '@/features/listings/shared/lib/money';

/** 1245 or 1,245 or 1,00,000, with up to 2 decimals. "39,50" is not read as 3950. */
const AMOUNT = /^₹?\s*(\d+|\d{1,3}(,\d{2,3})*,\d{3})(\.\d{1,2})?$/;

/**
 * What is typed in rupees becomes integer paise here and nowhere else (KAN-445). Everything after
 * the schema, the API too, works with paise.
 */
export const rupees = (wrong: string) =>
  z
    .string()
    .trim()
    .transform((text, context) => {
      const paise = AMOUNT.test(text) ? toPaise(text) : null;
      if (paise !== null && paise > 0) return paise;
      context.addIssue({ code: 'custom', message: wrong });
      return z.NEVER;
    });
