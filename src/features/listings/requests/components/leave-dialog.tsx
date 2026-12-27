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
import { DRAFT_DAYS } from '../lib/draft';

/** Leaving a new request that is not sent: keep it for later, or throw it away. */
export function LeaveDialog({
  open,
  onStay,
  onKeep,
  onDelete
}: {
  open: boolean;
  onStay: () => void;
  onKeep: () => void;
  onDelete: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onStay()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Leave this request?</DialogTitle>
          <DialogDescription>
            It is not sent yet. We keep what you typed on this device for {DRAFT_DAYS} days, so you
            can finish it later.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant='outline' className='text-destructive' onClick={onDelete}>
            Delete it
          </Button>
          <Button variant='outline' onClick={onStay}>
            Stay
          </Button>
          <Button onClick={onKeep}>Leave and keep</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
