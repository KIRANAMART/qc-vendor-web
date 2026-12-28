import type { StockItem } from '../../types';
import { itemName, pieces } from '../lib/names';
import { NumberLink } from './number-link';

/** The low stock level; a click changes it. */
export function LowAt({
  item,
  canManage,
  onOpen
}: {
  item: StockItem;
  canManage: boolean;
  onOpen: () => void;
}) {
  const { low_at: level } = item;
  if (!canManage) return <>{level === null ? 'None' : pieces(level)}</>;
  return (
    <NumberLink
      label={
        level === null
          ? `Set low stock level: ${itemName(item)}`
          : `Low stock level of ${itemName(item)}: ${level}`
      }
      onClick={onOpen}
    >
      {level === null ? 'Set' : pieces(level)}
    </NumberLink>
  );
}
