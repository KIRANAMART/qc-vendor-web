import type { VendorPrice } from './types';

/** Whole Wheat Atta, 5 kg: MRP ₹245.00, sold at ₹239.00. */
export const vendorPrice = (overrides: Partial<VendorPrice> = {}): VendorPrice => ({
  listing_id: 'l1',
  location_id: 'loc_1',
  product_id: 'wheat_atta',
  product: 'Whole Wheat Atta',
  brand: 'Hill Farm',
  label: '5 kg',
  detail: null,
  image: null,
  loose: false,
  mrp_paise: 24_500,
  price_paise: 23_900,
  percent_off: 2,
  mrp_only: false,
  lowest_price_paise: 9_800,
  mrp_went_up: false,
  changed_at: '2026-12-21T06:00:00Z',
  changed_by_name: 'Ramesh Sharma',
  version: 3,
  mrp_request: null,
  ...overrides
});
