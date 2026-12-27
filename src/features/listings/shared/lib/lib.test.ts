import { describe, expect, it } from 'vitest';
import { formatPaise, toPaise } from './money';
import { andList, plural, sizeName, sizesText } from './names';
import { addPath, requestFormPath, sendAgainPath } from './paths';

describe('money', () => {
  it('writes rupees the Indian way', () => {
    expect(formatPaise(24500)).toBe('₹245.00');
    expect(formatPaise(9_999_999)).toBe('₹99,999.99');
  });

  it.each([
    ['48', 4800],
    ['1,245.5', 124550],
    ['₹ 0.29', 29],
    ['19.99', 1999],
    ['', null],
    ['12.345', null],
    ['-5', null],
    ['abc', null]
  ])('reads %s', (text, paise) => expect(toPaise(text)).toBe(paise));
});

describe('names', () => {
  const size = (label: string, detail: string | null = null) => ({
    id: label,
    label,
    detail,
    barcode: null,
    mrp_paise: null,
    listings: []
  });

  it('names sizes, and counts them from four on', () => {
    expect(sizeName(size('180 ml', 'Kesar'))).toBe('180 ml, Kesar');
    expect(sizesText({ pack_sizes: [size('1 kg'), size('5 kg')] })).toBe('1 kg, 5 kg');
    expect(sizesText({ pack_sizes: ['1', '2', '3', '4'].map((s) => size(s)) })).toBe('4 sizes');
  });

  it('lists and counts', () => {
    expect(andList(['A', 'B', 'C'])).toBe('A, B and C');
    expect(andList(['A'])).toBe('A');
    expect(plural(1, 'size')).toBe('1 size');
    expect(plural(2, 'product')).toBe('2 products');
  });
});

describe('paths', () => {
  it('takes the search along to the form as barcode or name', () => {
    expect(requestFormPath(' 8901000000316 ')).toBe('/products/requests/new?barcode=8901000000316');
    expect(requestFormPath('ragi flour')).toBe('/products/requests/new?name=ragi+flour');
    expect(addPath('p1')).toBe('/products/catalog?add=p1');
    expect(sendAgainPath('NP-000218')).toBe('/products/requests/NP-000218/again');
  });
});
