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
import { itemName, pieces } from '../../shared/lib/names';
import type { ChangedCount } from '../hooks/use-count-edits';

/** More than 500 pieces on top of the old number is mostly a digit too many, so it is asked once. */
export function UnusualDialog({
  unusual,
  total,
  pending,
  onConfirm,
  onClose
}: {
  unusual: ChangedCount[];
  /** All numbers of this save. */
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
            {one ? `Is ${pieces(one.count)} right?` : `Are these ${unusual.length} right?`}
          </DialogTitle>
          <DialogDescription>
            If a number is too high, customers order goods you don&apos;t have, and you have to
            cancel.
          </DialogDescription>
        </DialogHeader>
        <ul className='flex max-h-60 flex-col gap-2 overflow-y-auto text-sm'>
          {unusual.map(({ item, count }) => (
            <li key={item.listing_id}>
              <strong>{itemName(item)}</strong> goes from {pieces(item.on_hand ?? 0)} to{' '}
              <strong>{pieces(count)}</strong> pieces.
            </li>
          ))}
        </ul>
        {others > 0 && (
          <p className='text-sm'>
            {others === 1 ? 'The other number is fine.' : `The other ${others} numbers are fine.`}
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
