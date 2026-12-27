import type { CatalogPackSize, CatalogProduct, Listing } from '../../types';

/** "180 ml, Kesar" */
export const sizeName = ({ label, detail }: Pick<CatalogPackSize, 'label' | 'detail'>) =>
  detail ? `${label}, ${detail}` : label;

/** "Toned Milk, 500 ml" */
export const listingName = ({ product, pack_size }: Pick<Listing, 'product' | 'pack_size'>) =>
  `${product.name}, ${sizeName(pack_size)}`;

/** Up to 3 sizes by name, more as a number. */
export const sizesText = ({ pack_sizes }: Pick<CatalogProduct, 'pack_sizes'>) =>
  pack_sizes.length > 3
    ? `${pack_sizes.length} sizes`
    : pack_sizes.map((size) => sizeName(size)).join(', ');

export const plural = (count: number, one: string, many = `${one}s`) =>
  `${count} ${count === 1 ? one : many}`;

/** "JP Nagar", "JP Nagar and Jayanagar", "A, B and C" */
export const andList = (names: string[]) =>
  names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
