import type { CatalogProduct } from '../../types';

/** Words of the add button: a product you sell already may miss a size, or only a location. */
export function addLabel({ added, name, pack_sizes }: CatalogProduct) {
  if (added !== 'some') return { text: 'Add', full: `Add ${name}` };
  const missing = pack_sizes.some(({ listings }) => listings.length === 0) ? 'size' : 'location';
  return { text: `Add ${missing}`, full: `Add a ${missing} for ${name}` };
}
