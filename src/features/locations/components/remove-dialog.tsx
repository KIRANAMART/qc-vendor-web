'use client';

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  buttonVariants,
  toast
} from '@kiranamart/ui-web';
import Link from 'next/link';
import { getModule } from '@/config/modules';
import { FormAlert } from '@/features/auth/components/form-alert';
import { failureText } from '@/lib/api/failure-text';
import { useRemoveLocation } from '../api/use-remove-location';
import { blockText, removeBlock } from '../lib/remove';
import type { OwnLocation } from '../types';

/** Asks before removing, or says what has to happen first. */
export function RemoveDialog({
  location,
  open,
  onOpenChange
}: {
  location: OwnLocation;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { mutateAsync, isPending, error, reset } = useRemoveLocation(location.id);
  const { name } = location;
  const block = removeBlock(location, error);
  const close = () => {
    onOpenChange(false);
    reset();
  };
  const remove = async () => {
    try {
      await mutateAsync();
    } catch {
      return; // Shown in the dialog.
    }
    toast.success(`${name} removed`);
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{block ? `You can't remove ${name} yet` : `Remove ${name}?`}</DialogTitle>
          <DialogDescription>
            {block
              ? blockText(block)
              : "It leaves your list, and the stock you entered for it is deleted. Old orders keep this address. You can't undo this."}
          </DialogDescription>
        </DialogHeader>
        {error && !block && <FormAlert>{failureText(`remove ${name}`, error)}</FormAlert>}
        <DialogFooter>
          <Button variant='outline' disabled={isPending} onClick={close}>
            {block ? 'Close' : 'Cancel'}
          </Button>
          {block?.reason === 'open_orders' && (
            <Link href={getModule('orders').href} className={buttonVariants()}>
              View orders
            </Link>
          )}
          {!block && (
            <Button variant='destructive' loading={isPending} onClick={() => void remove()}>
              Remove location
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
