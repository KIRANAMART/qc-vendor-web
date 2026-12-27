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
import { plural } from '../../shared/lib/names';

export function RemoveManyDialog({
  count,
  pending,
  onRemove,
  onClose
}: {
  count: number;
  pending: boolean;
  onRemove: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog open onOpenChange={(open) => !open && !pending && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Remove {plural(count, 'product')}?</DialogTitle>
          <DialogDescription>
            Customers can&apos;t buy them here any more. Your prices and stock for them are deleted.
            Products with open orders stay. Old orders are not changed.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant='outline' disabled={pending} onClick={onClose}>
            Cancel
          </Button>
          <Button variant='destructive' loading={pending} onClick={onRemove}>
            Remove
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
