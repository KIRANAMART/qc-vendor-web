'use client';

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  toast
} from '@kiranamart/ui-web';
import { failureText } from '@/lib/api/failure-text';
import { useSwitchOffLocation } from '../api/use-switch-off-location';
import { openOrdersText } from '../lib/status';
import type { OwnLocation } from '../types';

export function SwitchOffDialog({
  location,
  open,
  onOpenChange
}: {
  location: OwnLocation;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const switchOff = useSwitchOffLocation(location.id);
  const { name } = location;

  const stop = async () => {
    try {
      await switchOff.mutateAsync();
      toast.success(`${name} takes no new orders`);
    } catch (error) {
      toast.error(failureText(`switch off ${name}`, error));
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Stop orders at {name}?</DialogTitle>
          <DialogDescription>
            Customers can&apos;t order from this location until you switch it on again.{' '}
            {openOrdersText(location.open_orders)}
          </DialogDescription>
        </DialogHeader>
        <p>Closing for one day only? Add a closed day under Edit instead.</p>
        <DialogFooter>
          <Button variant='outline' onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant='destructive' loading={switchOff.isPending} onClick={() => void stop()}>
            Stop orders
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
