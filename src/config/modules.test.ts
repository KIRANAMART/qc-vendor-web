import { describe, expect, it } from 'vitest';
import { getModule, modulesFor, VENDOR_MODULES } from './modules';

const SHOP = ['listings.view', 'prices.view', 'locations.view', 'profile.view'];
const OWNER = ['staff.view', 'staff.manage', 'orders.view', 'inventory.view', ...SHOP];
const MANAGER = ['staff.view', 'orders.view', 'inventory.view', ...SHOP];
const PACKER = ['orders.view', 'orders.pack'];

const codes = (permissions: string[]) => modulesFor(permissions).map((m) => m.code);

describe('VENDOR_MODULES', () => {
  it('has the Release 1 modules', () => {
    expect(VENDOR_MODULES.map((m) => m.code)).toEqual([
      'overview',
      'orders',
      'products',
      'prices',
      'inventory',
      'locations',
      'staff',
      'profile'
    ]);
  });

  it('has unique codes and hrefs', () => {
    expect(new Set(VENDOR_MODULES.map((m) => m.code)).size).toBe(VENDOR_MODULES.length);
    expect(new Set(VENDOR_MODULES.map((m) => m.href)).size).toBe(VENDOR_MODULES.length);
  });

  it('getModule returns the module by code', () => {
    expect(getModule('orders').href).toBe('/orders');
  });

  it('shows Staff only to the owner, and packers only their orders', () => {
    expect(codes(OWNER)).toEqual(VENDOR_MODULES.map((m) => m.code));
    expect(codes(MANAGER)).toEqual([
      'overview',
      'orders',
      'products',
      'prices',
      'inventory',
      'locations',
      'profile'
    ]);
    expect(codes(PACKER)).toEqual(['overview', 'orders']);
  });
});
