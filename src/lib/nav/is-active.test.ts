import { describe, expect, it } from 'vitest';
import { isNavItemActive } from './is-active';

describe('isNavItemActive', () => {
  it('matches the page and its children', () => {
    expect(isNavItemActive('/orders', '/orders')).toBe(true);
    expect(isNavItemActive('/orders/123', '/orders')).toBe(true);
  });

  it('does not match a different page with the same prefix', () => {
    expect(isNavItemActive('/orders-archive', '/orders')).toBe(false);
  });

  it('only matches the root on the root page', () => {
    expect(isNavItemActive('/', '/')).toBe(true);
    expect(isNavItemActive('/orders', '/')).toBe(false);
  });
});
