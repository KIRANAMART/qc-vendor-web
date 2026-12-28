import { z } from 'zod';

export const MAX_PIECES = 99_999;
export const MAX_LEVEL = 9999;

/** "1,800" is 1800, "12,5" is not a number of pieces. */
const plain = (text: string) => {
  const trimmed = text.trim();
  return /^\d{1,3}(,\d{2,3})*,\d{3}$/.test(trimmed) ? trimmed.replaceAll(',', '') : trimmed;
};

const wholeNumber = (min: number, max: number) => {
  const range = `Enter a whole number from ${min} to ${max.toLocaleString('en-IN')}`;
  return z
    .string()
    .transform(plain)
    .superRefine((text, context) => {
      if (/^\d+[.,]\d*$/.test(text)) {
        context.addIssue({ code: 'custom', message: 'Whole pieces only' });
      } else if (!/^\d{1,9}$/.test(text) || Number(text) < min || Number(text) > max) {
        context.addIssue({ code: 'custom', message: range });
      }
    })
    .transform(Number);
};

/** What is on the shelf: 0 is a count too. */
export const countSchema = wholeNumber(0, MAX_PIECES);
/** New goods that came in. */
export const goodsSchema = wholeNumber(1, MAX_PIECES);
/** Low stock level. Empty is no level and is handled before. */
export const levelSchema = wholeNumber(0, MAX_LEVEL);

export type ReadNumber =
  | { value: number; problem?: undefined }
  | { value?: undefined; problem: string };

export function readNumber(schema: typeof countSchema, text: string): ReadNumber {
  const result = schema.safeParse(text);
  return result.success
    ? { value: result.data }
    : { problem: result.error.issues[0]?.message ?? 'Whole pieces only' };
}

/** An empty level takes the warning away. */
export function readLevel(text: string): { value: number | null } | { problem: string } {
  if (text.trim() === '') return { value: null };
  const read = readNumber(levelSchema, text);
  return read.problem === undefined ? { value: read.value } : { problem: read.problem };
}
