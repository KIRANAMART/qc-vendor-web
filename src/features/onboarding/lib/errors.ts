import { ApiError } from '@/lib/api/api-error';
import type { ChangeItem, MissingThing } from '../types';

const OUTDATED = [
  'VENDOR_APPLICATION_ALREADY_SUBMITTED',
  'VENDOR_APPLICATION_ALREADY_DECIDED',
  'VENDOR_APPLICATION_ITEM_LOCKED',
  'VENDOR_APPLICATION_NOT_REJECTED'
];

/** Changed in another tab or by staff meanwhile: load it again, the right page follows from that. */
export const isOutdated = (error: unknown) =>
  error instanceof ApiError && OUTDATED.includes(error.code);

/** "Couldn't save. Check your internet and try again. Request id 3c19-77d0." */
export function failureText(what: string, error: unknown): string {
  const id = error instanceof ApiError && error.requestId ? ` Request id ${error.requestId}.` : '';
  const reason =
    error instanceof ApiError && !error.isRetryable
      ? error.message
      : 'Check your internet and try again.';
  return `Couldn't ${what}. ${reason}${id}`;
}

/** missing[] of 409 VENDOR_APPLICATION_INCOMPLETE. */
export const missingOf = (error: unknown): MissingThing[] =>
  error instanceof ApiError && Array.isArray(error.problem.missing)
    ? (error.problem.missing as MissingThing[])
    : [];

/** items[] of 409 VENDOR_APPLICATION_NOT_ALL_FIXED. */
export const notFixedOf = (error: unknown): ChangeItem[] =>
  error instanceof ApiError && Array.isArray(error.problem.items)
    ? (error.problem.items as ChangeItem[])
    : [];
