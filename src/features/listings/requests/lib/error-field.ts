import type { FormSize, RequestValues } from './values';

export type RequestErrorField =
  | Exclude<keyof RequestValues, 'sizes'>
  | `sizes[${number}].${keyof FormSize}`;

const SAME_NAME: readonly string[] = [
  'photos',
  'name',
  'brand_name',
  'category_id',
  'no_prescription_needed',
  'sold_as',
  'food_type',
  'storage',
  'shelf_life',
  'country_of_origin',
  'location_ids'
] satisfies (keyof RequestValues)[];
const SIZE_FIELDS: Record<string, keyof FormSize> = {
  size: 'size',
  unit: 'unit',
  mrp_paise: 'mrp',
  barcode: 'barcode'
};
const LABEL_FIELDS: readonly string[] = ['maker', 'care', 'fssai', 'ingredients'];

/** The field that shows a message of the server: "sizes.0.barcode" -> "sizes[0].barcode". */
export function requestFieldOf(serverField: string): RequestErrorField | null {
  const [name, second = '', third = ''] = serverField.split('.');
  if (name === 'sizes') return `sizes[${Number(second) || 0}].${SIZE_FIELDS[third] ?? 'size'}`;
  if (name === 'label') return LABEL_FIELDS.includes(second) ? (second as 'maker') : null;
  if (name === 'unbranded') return 'brand_name';
  return SAME_NAME.includes(name) ? (name as RequestErrorField) : null;
}
