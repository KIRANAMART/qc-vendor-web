import type { ProductRequest } from '../../types';
import { REJECT_REASON_LABELS } from './labels';

export interface HistoryEntry {
  title: string;
  text: string;
  at: string;
}

/** Newest first. Names of our staff are never shown. */
export function historyOf(request: ProductRequest): HistoryEntry[] {
  const { sent_at, sent_by, decided_at, withdrawn_at, withdrawn_by, previous } = request;
  const entries: HistoryEntry[] = [];
  if (withdrawn_at) {
    const text = withdrawn_by ? `by ${withdrawn_by}` : '';
    entries.push({ title: 'Taken back', text, at: withdrawn_at });
  } else if (decided_at && request.status === 'approved') {
    const text =
      request.decision === 'added_to_existing'
        ? `added to ${request.product?.name}`
        : 'as a new product';
    entries.push({ title: 'Approved', text, at: decided_at });
  } else if (decided_at) {
    const text = request.reject_reason ? REJECT_REASON_LABELS[request.reject_reason] : '';
    entries.push({ title: 'Not approved', text, at: decided_at });
  }
  const after = previous ? `, after ${previous.number}` : '';
  entries.push({ title: 'Sent', text: `by ${sent_by}${after}`, at: sent_at });
  return entries;
}
