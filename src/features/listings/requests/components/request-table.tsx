import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@kiranamart/ui-web';
import { formatDate } from '@/lib/format';
import { ProductPicture } from '../../shared/components/product-picture';
import type { RequestListItem } from '../../types';
import { REJECT_REASON_LABELS } from '../lib/labels';
import { NextStep } from './next-step';
import { RequestLink } from './request-link';
import { RequestStatusBadge } from './request-status-badge';

export interface RequestRowsProps {
  requests: RequestListItem[];
  canManage?: boolean;
}

/** The list from 768 px up. */
export function RequestTable({ requests, canManage }: RequestRowsProps) {
  return (
    <Table aria-label='Requests'>
      <TableHeader>
        <TableRow>
          <TableHead>Product</TableHead>
          <TableHead>Sizes</TableHead>
          <TableHead>Sent</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Next</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {requests.map((request) => (
          <TableRow key={request.id}>
            <TableHead scope='row' className='h-auto py-2.5 whitespace-normal'>
              <span className='flex items-center gap-3'>
                <ProductPicture src={request.photo_url} />
                <span className='flex flex-col'>
                  <RequestLink request={request} />
                  <span className='text-muted-foreground text-xs font-normal'>
                    {[request.number, request.brand_name].filter(Boolean).join(' · ')}
                  </span>
                </span>
              </span>
            </TableHead>
            <TableCell className='whitespace-normal'>{request.sizes.join(', ')}</TableCell>
            <TableCell>{formatDate(request.sent_at)}</TableCell>
            <TableCell className='whitespace-normal'>
              <RequestStatusBadge status={request.status} />
              {request.reject_reason && (
                <span className='text-destructive mt-1 block text-xs'>
                  {REJECT_REASON_LABELS[request.reject_reason]}
                </span>
              )}
            </TableCell>
            <TableCell className='whitespace-normal'>
              <NextStep request={request} canManage={canManage} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
