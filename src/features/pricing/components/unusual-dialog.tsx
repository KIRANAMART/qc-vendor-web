'use client';

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@kiranamart/ui-web';
import { formatPaise } from '@/features/listings/shared/lib/money';
import type { ChangedPrice } from '../hooks/use-price-edits';
import { priceName } from '../lib/names';

/** More than 50% away from the price of now is mostly a missing digit, so it is asked once. */
export function UnusualDialog({
  unusual,
  total,
  pending,
  onConfirm,
  onClose
}: {
  unusual: ChangedPrice[];
  /** All prices of this save. */
  total: number;
  pending: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const one = unusual.length === 1 ? unusual[0] : null;
  const others = total - unusual.length;
  return (
    <Dialog open onOpenChange={(open) => !open && !pending && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {one ? `Is ${formatPaise(one.paise)} right?` : `Are these ${unusual.length} right?`}
          </DialogTitle>
          <DialogDescription>
            {one ? 'It is' : 'They are'} more than 50% away from the price of now. Customers can
            order at the new price at once.
          </DialogDescription>
        </DialogHeader>
        <ul className='flex max-h-60 flex-col gap-2 overflow-y-auto text-sm'>
          {unusual.map(({ price, paise }) => (
            <li key={price.listing_id}>
              <strong>{priceName(price)}</strong> goes from {formatPaise(price.price_paise ?? 0)} to{' '}
              <strong>{formatPaise(paise)}</strong>.
            </li>
          ))}
        </ul>
        {others > 0 && (
          <p className='text-sm'>
            {others === 1 ? 'The other price is fine.' : `The other ${others} prices are fine.`}
          </p>
        )}
        <DialogFooter>
          <Button variant='outline' disabled={pending} onClick={onClose}>
            Change {one ? 'it' : 'them'}
          </Button>
          <Button variant='destructive' loading={pending} onClick={onConfirm}>
            {total === 1 ? 'Yes, save it' : `Yes, save all ${total}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
