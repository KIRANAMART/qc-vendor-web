import { Badge } from '@kiranamart/ui-web';
import { formatPaise } from '@/features/listings/shared/lib/money';
import type { VendorPrice } from '../types';

/** The MRP of our catalog, and whether the vendor asked for a new one. */
export function MrpText({ price }: { price: VendorPrice }) {
  const { mrp_paise: mrp, mrp_request: request } = price;
  return (
    <span className='flex flex-col items-start gap-1 tabular-nums'>
      {mrp === null ? 'Not set' : formatPaise(mrp)}
      {request?.status === 'waiting' && (
        <Badge variant='outline' title={`Asked for ${formatPaise(request.mrp_paise)}`}>
          New MRP asked
        </Badge>
      )}
    </span>
  );
}
