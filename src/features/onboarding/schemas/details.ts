import { z } from 'zod';
import type { DetailName, DetailValues } from '../config/details';
import { indiaDay } from '../lib/format';

/** Licences must be valid for this many more days (backend: licence_min_days_left). */
export const LICENCE_MIN_DAYS = 30;

const text = (min: number, max: number, message: string) =>
  z.string().trim().min(min, message).max(max, message);
const pattern = (regex: RegExp, message: string) => z.string().trim().regex(regex, message);
const picked = (message: string) => z.string().min(1, message);

const licenceDate = z
  .string()
  .min(1, 'Pick a date')
  .refine(
    (day) => day === '' || day >= indiaDay(LICENCE_MIN_DAYS),
    `Needs at least ${LICENCE_MIN_DAYS} days left`
  );

/** Format rules of a complete application, same as the backend's ApplicationProblems. */
const RULES = {
  shop_name: text(2, 60, 'Enter 2 to 60 letters'),
  legal_name: text(2, 120, 'Enter the name on your GST certificate'),
  business_type: picked('Pick a type'),
  city_id: picked('Pick your city'),
  building_street: text(1, 160, 'Enter the building and street'),
  area: text(1, 60, 'Enter the area'),
  pincode: pattern(/^[1-9]\d{5}$/, 'Enter 6 digits'),
  sells: z.array(z.string()).min(1, 'Pick at least one'),
  delivery_mode: picked('Pick one'),
  owner_name: text(2, 120, "Enter the owner's full name"),
  owner_email: z
    .string()
    .trim()
    .max(191, 'Enter a full email, like name@example.com')
    .pipe(z.email('Enter a full email, like name@example.com')),
  gstin: z.string().superRefine((value, ctx) => {
    if (/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(value)) return;
    const message =
      value.length > 0 && value.length !== 15
        ? `A GSTIN has 15 letters and numbers. This has ${value.length}`
        : 'A GSTIN has 15 letters and numbers, like 29ABCDE1234F1Z5';
    ctx.addIssue({ code: 'custom', message });
  }),
  pan: pattern(/^[A-Z]{5}\d{4}[A-Z]$/, 'PAN is 5 letters, 4 digits, 1 letter'),
  fssai_number: pattern(/^\d{14}$/, 'An FSSAI licence number has 14 digits'),
  fssai_valid_until: licenceDate,
  address_proof_type: picked('Pick the type of proof'),
  drug_licence_number: text(3, 50, 'Enter the number as printed'),
  drug_licence_valid_until: licenceDate,
  bank_account_name: text(2, 120, 'Enter the name as the bank has it'),
  bank_account_number: z.string(),
  bank_account_number_confirmation: z.string(),
  bank_ifsc: pattern(/^[A-Z]{4}0[A-Z0-9]{6}$/, 'IFSC has 11 letters and numbers. The 5th is a zero')
} satisfies Record<DetailName, z.ZodType>;

/** Checks only the details that are on the page. */
export function detailsSchema(
  names: readonly DetailName[],
  { accountSaved }: { accountSaved: boolean }
): z.ZodType<DetailValues, DetailValues> {
  const shape = Object.fromEntries(names.map((name) => [name, RULES[name]]));
  const schema = z.object(shape).superRefine((raw, ctx) => {
    if (!names.includes('bank_account_number')) return;
    const values = raw as unknown as DetailValues;
    const number = values.bank_account_number;
    // An empty box keeps the saved number.
    if (number === '' && accountSaved) return;
    if (!/^\d{9,18}$/.test(number)) {
      ctx.addIssue({
        code: 'custom',
        path: ['bank_account_number'],
        message: 'Enter 9 to 18 digits'
      });
    } else if (values.bank_account_number_confirmation !== number) {
      ctx.addIssue({
        code: 'custom',
        path: ['bank_account_number_confirmation'],
        message: "The two numbers don't match"
      });
    }
  });
  return schema as unknown as z.ZodType<DetailValues, DetailValues>;
}
