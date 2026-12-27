import { formatDate } from '@/lib/format';
import { ProductPicture } from '../../shared/components/product-picture';
import { REJECT_REASON_LABELS } from '../lib/labels';
import { NextStep } from './next-step';
import { RequestLink } from './request-link';
import { RequestStatusBadge } from './request-status-badge';
import type { RequestRowsProps } from './request-table';

/** The list on phones. */
export function RequestCards({ requests, canManage }: RequestRowsProps) {
  return (
    <ul aria-label='Requests' className='flex flex-col gap-3'>
      {requests.map((request) => (
        <li key={request.id} className='flex items-start gap-3 rounded-xl border p-3 text-sm'>
          <ProductPicture src={request.photo_url} size='md' />
          <div className='flex min-w-0 flex-1 flex-col gap-1'>
            <span className='flex items-start justify-between gap-2'>
              <RequestLink request={request} />
              <RequestStatusBadge status={request.status} />
            </span>
            <span className='text-muted-foreground text-xs'>
              {request.sizes.join(', ')} · {formatDate(request.sent_at)}
            </span>
            {request.reject_reason && (
              <span className='text-destructive text-xs'>
                {REJECT_REASON_LABELS[request.reject_reason]}
              </span>
            )}
            <NextStep request={request} canManage={canManage} />
          </div>
        </li>
      ))}
    </ul>
  );
}
