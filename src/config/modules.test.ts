import { describe, expect, it } from 'vitest';
import { getModule, modulesFor, VENDOR_MODULES } from './modules';

const OWNER = ['staff.view', 'staff.manage', 'orders.view', 'inventory.view'];
const MANAGER = ['staff.view', 'orders.view', 'inventory.view'];
const PACKER = ['orders.view', 'orders.pack'];

const codes = (permissions: string[]) => modulesFor(permissions).map((m) => m.code);

describe('VENDOR_MODULES', () => {
  it('has the Release 1 modules: overview, orders, inventory and staff', () => {
    expect(VENDOR_MODULES.map((m) => m.code)).toEqual(['overview', 'orders', 'inventory', 'staff']);
  });

  it('has unique codes and hrefs', () => {
    expect(new Set(VENDOR_MODULES.map((m) => m.code)).size).toBe(VENDOR_MODULES.length);
    expect(new Set(VENDOR_MODULES.map((m) => m.href)).size).toBe(VENDOR_MODULES.length);
  });

  it('getModule returns the module by code', () => {
    expect(getModule('orders').href).toBe('/orders');
  });

  it('shows Staff only to the owner and hides Inventory from packers', () => {
    expect(codes(OWNER)).toEqual(['overview', 'orders', 'inventory', 'staff']);
    expect(codes(MANAGER)).toEqual(['overview', 'orders', 'inventory']);
    expect(codes(PACKER)).toEqual(['overview', 'orders']);
  });
});
