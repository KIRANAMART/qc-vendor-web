import type { StockItem } from '../../types';

export const sizeOf = ({ label, detail }: Pick<StockItem, 'label' | 'detail'>) =>
  detail ? `${label}, ${detail}` : label;

/** "Toned Milk, 500 ml" */
export const itemName = (item: Pick<StockItem, 'product' | 'label' | 'detail'>) =>
  `${item.product}, ${sizeOf(item)}`;

/** 12400 -> "12,400" */
export const pieces = (count: number) => count.toLocaleString('en-IN');
