'use client';

import { toast } from '@kiranamart/ui-web';
import { failureText } from '@/lib/api/failure-text';
import type { StockItem } from '../../types';
import { useMarkSoldOut } from '../api/use-mark-sold-out';
import { useSellAgain } from '../api/use-sell-again';
import { itemName } from '../lib/names';

/** Works at once without a question, with Undo in the message (INV-W3.1). The number stays. */
export function useSoldOutSwitch(item: StockItem) {
  const mark = useMarkSoldOut();
  const sell = useSellAgain();
  const { listing_id: id } = item;
  const name = itemName(item);

  const soldOut = async (undo: boolean) => {
    try {
      await mark.mutateAsync(id);
      toast(`${name} is sold out`, undo ? { action: action(() => sellAgain(false)) } : undefined);
    } catch (error) {
      toast.error(failureText(`mark ${name} as sold out`, error));
    }
  };
  const sellAgain = async (undo: boolean) => {
    try {
      await sell.mutateAsync(id);
      toast.success(
        `${name} is on sale again`,
        undo ? { action: action(() => soldOut(false)) } : undefined
      );
    } catch (error) {
      toast.error(failureText(`put ${name} on sale again`, error));
    }
  };
  return {
    pending: mark.isPending || sell.isPending,
    set: (inStock: boolean) => void (inStock ? sellAgain(true) : soldOut(true))
  };
}

const action = (undo: () => Promise<void>) => ({ label: 'Undo', onClick: () => void undo() });
