import { andList } from '../../shared/lib/names';
import type { ProductRequest } from '../../types';

/** After a merge: "Your 200 g size is new in the catalog." Empty when we had them all. */
export function newSizesText({ sizes }: Pick<ProductRequest, 'sizes'>): string {
  const added = sizes.filter(({ became }) => became?.new).map(({ label }) => label);
  if (added.length === 0) return '';
  return added.length === 1
    ? `Your ${added[0]} size is new in the catalog.`
    : `Your sizes ${andList(added)} are new in the catalog.`;
}

/** What became of one size, when the request was approved. */
export function becameText(size: ProductRequest['sizes'][number]): string {
  if (!size.became) return '';
  return size.became.new ? 'Added as a new size' : `Same as our ${size.became.label}`;
}
