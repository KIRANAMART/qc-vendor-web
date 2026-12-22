import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@kiranamart/ui-web';
import type { SaveWarning } from '../lib/save-warning';

/** Asked before saving something that stops orders or makes the area smaller. */
export function SaveQuestion({
  warning,
  onCancel,
  onConfirm
}: {
  warning: SaveWarning;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const [first, ...others] = warning.paragraphs;
  return (
    <Dialog open onOpenChange={(open) => !open && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{warning.title}</DialogTitle>
          <DialogDescription>{first}</DialogDescription>
        </DialogHeader>
        {others.map((text) => (
          <p key={text}>{text}</p>
        ))}
        <DialogFooter>
          <Button variant='outline' onClick={onCancel}>
            Cancel
          </Button>
          <Button variant={warning.stopsOrders ? 'destructive' : 'default'} onClick={onConfirm}>
            {warning.confirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
