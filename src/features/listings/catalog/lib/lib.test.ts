import { describe, expect, it } from 'vitest';
import type { CatalogPackSize, CatalogProduct } from '../../types';
import { addLabel } from './add-label';
import { brandRuleText } from './brand-rule';
import { fromMrpText } from './from-mrp';
import { soldEverywhere, soldText } from './sold-at';

const size = (mrp_paise: number | null, ...places: (string | null)[]): CatalogPackSize => ({
  id: 's',
  label: '1 kg',
  detail: null,
  barcode: null,
  mrp_paise,
  listings: places.map((location_id, i) => ({ listing_id: String(i), location_id }))
});
const A = { id: 'a', name: 'Jayanagar' };
const B = { id: 'b', name: 'JP Nagar' };
const C = { id: 'c', name: 'Banashankari' };

describe('soldText', () => {
  it('says where, in the words that fit the number of locations', () => {
    expect(soldText(size(1), [A, B], false)).toBeNull();
    expect(soldText(size(1, 'a'), [A], false)).toBe('You sell it');
    expect(soldText(size(1, 'a'), [A, B], false)).toBe('You sell it at Jayanagar');
    expect(soldText(size(1, 'a', 'b'), [A, B], false)).toBe('You sell it at both locations');
    expect(soldText(size(1, 'a', 'b', 'c'), [A, B, C], false)).toBe('You sell it at all locations');
    expect(soldText(size(1, null), [], true)).toBe('You sell it');
  });

  it('locks a size only when it is sold everywhere', () => {
    expect(soldEverywhere(size(1, 'a'), [A, B], false)).toBe(false);
    expect(soldEverywhere(size(1), [], false)).toBe(false);
    expect(soldEverywhere(size(1, null), [], true)).toBe(true);
  });
});

describe('addLabel', () => {
  const text = (added: CatalogProduct['added'], ...pack_sizes: CatalogPackSize[]) =>
    addLabel({ added, name: 'Rice', pack_sizes } as CatalogProduct);

  it('says what is missing', () => {
    expect(text('none', size(1))).toEqual({ text: 'Add', full: 'Add Rice' });
    expect(text('some', size(1, 'a'), size(2)).text).toBe('Add size');
    expect(text('some', size(1, 'a'), size(2, 'b'))).toEqual({
      text: 'Add location',
      full: 'Add a location for Rice'
    });
  });
});

describe('prices', () => {
  it('shows the lowest MRP', () => {
    expect(fromMrpText({ pack_sizes: [size(5800), size(4000), size(null)] })).toBe(
      'MRP from ₹40.00'
    );
    expect(fromMrpText({ pack_sizes: [size(5800)] })).toBe('MRP ₹58.00');
    expect(fromMrpText({ pack_sizes: [size(null)] })).toBe('');
  });

  it('warns about the price rule of the brand', () => {
    const brand = { id: 'x', name: 'Nandi', max_discount_percent: 10 };
    expect(brandRuleText({ brand: { ...brand, price_rule: 'mrp_only' } })).toMatch('at MRP only');
    expect(brandRuleText({ brand: { ...brand, price_rule: 'max_discount' } })).toMatch('10% below');
    expect(brandRuleText({ brand: { ...brand, price_rule: 'up_to_mrp' } })).toBe('');
    expect(brandRuleText({ brand: null })).toBe('');
  });
});
