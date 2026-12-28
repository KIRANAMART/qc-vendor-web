import type { StockItem } from '../../types';
import { itemName, pieces } from '../lib/names';
import { NumberLink } from './number-link';

/** Pieces promised to open orders; a click shows which ones. */
export function InOrders({ item, onOpen }: { item: StockItem; onOpen: () => void }) {
  if (item.reserved === 0) return <>0</>;
  return (
    <NumberLink label={`Orders with ${itemName(item)}: ${item.reserved}`} onClick={onOpen}>
      {pieces(item.reserved)}
    </NumberLink>
  );
}
