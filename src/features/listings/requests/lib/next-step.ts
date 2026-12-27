import { firstName, formatDayMonth } from '@/lib/format';
import type { RequestListItem } from '../../types';

/** What happens now: what the vendor can do, or what they wait for. */
export function nextStep(request: RequestListItem): string {
  if (request.can_send_again) return 'Send again';
  switch (request.status) {
    case 'waiting':
      return 'We are checking it';
    case 'approved':
      return request.product_name &&
        request.product_name.toLowerCase() !== request.name.toLowerCase()
        ? `Sold as ${request.product_name}`
        : 'Set price and stock';
    case 'rejected':
      return "Can't be sold here";
    case 'withdrawn':
      return takenBackText(request) || 'Sent again';
  }
}

export function takenBackText({
  withdrawn_at,
  withdrawn_by
}: Pick<RequestListItem, 'withdrawn_at' | 'withdrawn_by'>): string {
  if (!withdrawn_at) return '';
  const by = firstName(withdrawn_by);
  return `${by ? `By ${by}, ` : ''}${formatDayMonth(withdrawn_at)}`;
}
