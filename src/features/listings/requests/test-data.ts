import type { ShopCategory } from '../types';
import { emptyValues, type RequestRules, type RequestValues } from './lib/values';

// Made-up records for the tests of the request form.
const category = (id: string, changes: Partial<ShopCategory> = {}): ShopCategory => ({
  id,
  name: id,
  parent_id: null,
  path: ['Main', id],
  holds_products: true,
  food: true,
  medicine: false,
  ...changes
});

export const testRules = (changes: Partial<RequestRules> = {}): RequestRules => ({
  categories: [
    category('flours'),
    category('cleaners', { food: false }),
    category('cough_cold', { food: false, medicine: true })
  ],
  options: {
    food_types: [{ code: 'veg', label: 'Veg' }],
    storages: [{ code: 'chilled', label: 'Chilled' }],
    countries: [{ code: 'in', label: 'India' }],
    shelf_life_days: { min: 1, max: 1825 },
    units: ['g', 'kg', 'ml', 'l', 'piece', 'pack'],
    limits: {
      sizes: 20,
      photos: 6,
      photo_min_pixels: 800,
      photo_max_bytes: 10_485_760,
      photo_types: ['image/jpeg'],
      waiting_requests: 50
    }
  },
  dark: false,
  ...changes
});

export const testValues = (changes: Partial<RequestValues> = {}): RequestValues => ({
  ...emptyValues(testRules(), { location_ids: ['loc_1'] }),
  photos: [
    { id: 'up_2', from: 'upload', kind: 'back', file_name: 'b.jpg', url: '' },
    { id: 'up_1', from: 'upload', kind: 'front', file_name: 'f.jpg', url: '' }
  ],
  name: ' Ragi Flour ',
  brand_name: 'Hill Farm',
  category_id: 'flours',
  sizes: [{ size: '500', unit: 'g', mrp: '48', barcode: '8901 0000 00316' }],
  food_type: 'veg',
  storage: 'chilled',
  shelf_life: '180',
  ...changes
});
