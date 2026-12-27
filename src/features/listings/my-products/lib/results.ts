import { plural } from '../../shared/lib/names';

export interface BulkResult {
  done: string[];
  failed: { listing_id: string; message: string }[];
}

/** "9 paused, 1 could not be paused: …" The reason is that of the first one. */
export function bulkText({ done, failed }: BulkResult, verb: string): string {
  const ok = `${done.length} ${verb}`;
  if (failed.length === 0) return ok;
  const reasons = new Set(failed.map(({ message }) => message));
  const reason =
    reasons.size === 1 ? `. ${failed[0].message}` : '. Open them one by one to see why.';
  return `${ok}, ${failed.length} could not be ${verb}${reason}`;
}

export const copiedText = (added: number, places: number) =>
  added === 0
    ? 'Nothing to copy: it is sold there already'
    : `${plural(added, 'product')} added at ${plural(places, 'other location')}`;
