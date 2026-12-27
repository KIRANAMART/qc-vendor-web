import { readDraft } from '@/lib/forms/draft';
import type { RequestValues } from './values';

/** Unsent photos are deleted by the backend after 7 days, so a draft can't live longer. */
export const DRAFT_DAYS = 7;

/** One unfinished request per person and shop on this device. */
export const draftName = (userId: string) => `product-request:${userId}`;

/** On top of an empty form, so a draft of an older version of the form still opens. */
export function readRequestDraft(userId: string, empty: RequestValues, ownLocationIds: string[]) {
  const draft = readDraft<Partial<RequestValues>>(draftName(userId), DRAFT_DAYS);
  if (!draft) return null;
  const values = { ...empty, ...draft.values };
  return {
    savedAt: draft.savedAt,
    // One may have been removed since.
    values: {
      ...values,
      location_ids: values.location_ids.filter((id) => ownLocationIds.includes(id))
    }
  };
}
