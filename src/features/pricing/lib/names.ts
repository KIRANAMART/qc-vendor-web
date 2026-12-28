import type { VendorPrice } from '../types';

export const sizeOf = ({ label, detail }: Pick<VendorPrice, 'label' | 'detail'>) =>
  detail ? `${label}, ${detail}` : label;

/** "Toned Milk, 500 ml" */
export const priceName = (price: Pick<VendorPrice, 'product' | 'label' | 'detail'>) =>
  `${price.product}, ${sizeOf(price)}`;

/** The same pack size, maybe at another location: the API gives no pack size id. */
export const isSamePack = (a: VendorPrice, b: VendorPrice) =>
  a.product_id === b.product_id && a.label === b.label && a.detail === b.detail;
