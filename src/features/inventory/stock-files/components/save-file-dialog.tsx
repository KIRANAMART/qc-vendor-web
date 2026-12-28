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
import { useState } from 'react';
import { CheckRow } from '@/components/check-row';
import { FormAlert } from '@/features/auth/components/form-alert';
import { plural } from '@/features/listings/shared/lib/names';
import { failureText } from '@/lib/api/failure-text';
import type { StockFile } from '../../types';
import { useStartStockFile } from '../api/use-start-stock-file';
import { changesCount, countsOf } from '../lib/file-state';

/** What is going to happen, in numbers. The tick is needed only when something is unusual. */
export function SaveFileDialog({ file, onClose }: { file: StockFile; onClose: () => void }) {
  const start = useStartStockFile(file);
  const [looked, setLooked] = useState(false);
  const counts = countsOf(file);
  const { look_again: look, left_out: left } = counts;
  const lines = [
    counts.up + counts.down > 0 &&
      `${plural(counts.up, 'number goes', 'numbers go')} up, ${counts.down} down.`,
    counts.sold_out > 0 &&
      `${plural(counts.sold_out, 'product is', 'products are')} marked sold out.`,
    counts.sell_again > 0 &&
      `${plural(counts.sell_again, 'product is', 'products are')} on sale again.`,
    counts.levels > 0 &&
      `${plural(counts.levels, 'low stock level changes', 'low stock levels change')}.`,
    counts.out_after > 0 &&
      `${plural(counts.out_after, 'product is', 'products are')} out of stock after this.`,
    left > 0 &&
      `${plural(left, 'row', 'rows')} with a problem ${left === 1 ? 'is' : 'are'} left out.`
  ].filter((line): line is string => line !== false);

  const save = async () => {
    try {
      await start.mutateAsync(look > 0);
      onClose();
    } catch {
      // Shown in the dialog.
    }
  };
  return (
    <Dialog open onOpenChange={(open) => !open && !start.isPending && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Save {changesCount(counts.change)}?</DialogTitle>
          <DialogDescription>
            For {file.location.name}. Customers see the new numbers at once.
          </DialogDescription>
        </DialogHeader>
        {start.error && <FormAlert>{failureText('save the file', start.error)}</FormAlert>}
        <ul className='flex list-disc flex-col gap-1.5 pl-5 text-sm'>
          {lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        {look > 0 && (
          <CheckRow
            checked={looked}
            disabled={start.isPending}
            onChange={setLooked}
            label={`I looked at the ${plural(look, 'unusual number')}`}
          />
        )}
        <DialogFooter>
          <Button variant='outline' disabled={start.isPending} onClick={onClose}>
            Cancel
          </Button>
          <Button
            loading={start.isPending}
            disabled={start.isPending || (look > 0 && !looked)}
            onClick={() => void save()}
          >
            Save {changesCount(counts.change)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
