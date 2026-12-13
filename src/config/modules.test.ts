import { describe, expect, it } from 'vitest';
import { getModule, VENDOR_MODULES } from './modules';

describe('VENDOR_MODULES', () => {
  it('has the Release 1 modules: overview, orders and inventory', () => {
    expect(VENDOR_MODULES.map((m) => m.code)).toEqual(['overview', 'orders', 'inventory']);
  });

  it('has unique codes and hrefs', () => {
    expect(new Set(VENDOR_MODULES.map((m) => m.code)).size).toBe(VENDOR_MODULES.length);
    expect(new Set(VENDOR_MODULES.map((m) => m.href)).size).toBe(VENDOR_MODULES.length);
  });

  it('getModule returns the module by code', () => {
    expect(getModule('orders').href).toBe('/orders');
  });
});
