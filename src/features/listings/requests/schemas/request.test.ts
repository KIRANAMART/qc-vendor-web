import { describe, expect, it } from 'vitest';
import type { RequestRules, RequestValues } from '../lib/values';
import { testRules, testValues } from '../test-data';
import { requestSchema } from './request';

function problems(changes: Partial<RequestValues>, rules: RequestRules = testRules()) {
  const { error } = requestSchema(rules).safeParse(testValues(changes));
  return Object.fromEntries(
    (error?.issues ?? []).map(({ path, message }) => [path.join('.'), message])
  );
}
const size = (text: string, unit: 'g' | 'kg' | 'ml' | 'l', barcode = '') => ({
  size: text,
  unit,
  mrp: '10',
  barcode
});

describe('requestSchema', () => {
  it('takes a complete request', () => expect(problems({})).toEqual({}));

  it('asks for what is missing', () => {
    expect(
      problems({
        photos: [],
        name: 'Ra',
        brand_name: ' ',
        category_id: '',
        sizes: [{ size: '', unit: undefined, mrp: '', barcode: '' }],
        food_type: undefined,
        storage: undefined,
        shelf_life: '',
        country_of_origin: undefined,
        location_ids: []
      })
    ).toEqual({
      photos: 'Add a photo of the back with the label',
      name: 'Enter 3 to 120 letters',
      brand_name: 'Enter the brand, or tick "It has no brand"',
      category_id: 'Pick a category',
      'sizes.0.size': 'Enter a size',
      'sizes.0.unit': 'Pick a unit',
      'sizes.0.mrp': 'Enter the MRP',
      food_type: 'Pick one',
      storage: 'Pick one',
      shelf_life: 'Enter 1 to 1,825 days',
      country_of_origin: 'Pick one',
      location_ids: 'Pick at least one location'
    });
  });

  it('finds the same size written another way, and a barcode used twice', () => {
    expect(problems({ sizes: [size('500', 'ml'), size('0.5', 'l')] })).toEqual({
      'sizes.1.size': 'Same as 500 ml'
    });
    expect(problems({ sizes: [size('500', 'g'), size('500', 'ml')] })).toEqual({});
    const code = '8901000000316';
    expect(problems({ sizes: [size('1', 'g', code), size('2', 'g', `0${code}`)] })).toEqual({
      'sizes.1.barcode': 'You used this barcode twice'
    });
  });

  it('checks the numbers', () => {
    expect(problems({ sizes: [size('0', 'g', '8901000000317')] })).toEqual({
      'sizes.0.size': 'Enter a number above 0',
      'sizes.0.barcode': 'Check the number, one digit is wrong'
    });
    expect(problems({ sizes: [{ ...size('1', 'g', '123'), mrp: '100000' }] })).toEqual({
      'sizes.0.mrp': 'Enter an amount from 0.01 to 99,999.99',
      'sizes.0.barcode': 'Enter the 8, 12, 13 or 14 digits under the barcode'
    });
    expect(problems({ shelf_life: '1826', fssai: '123' })).toEqual({
      shelf_life: 'Enter 1 to 1,825 days',
      fssai: 'The FSSAI number has 14 digits'
    });
  });

  it('asks less for loose items, cleaners and stock in our dark stores', () => {
    const front = testValues().photos.filter(({ kind }) => kind === 'front');
    const loose = { sold_as: 'loose' as const, photos: front, sizes: [size('1', 'kg', 'x')] };
    expect(problems({ ...loose, unbranded: true, brand_name: '' })).toEqual({});
    expect(
      problems({ category_id: 'cleaners', food_type: undefined, shelf_life: '', fssai: '1' })
    ).toEqual({});
    expect(problems({ location_ids: [] }, testRules({ dark: true }))).toEqual({});
  });

  it('medicines: only without prescription and in closed packs', () => {
    expect(problems({ category_id: 'cough_cold', sold_as: 'loose' })).toEqual({
      no_prescription_needed: 'We only sell medicines that need no prescription',
      sold_as: 'Medicines are only sold in closed packs'
    });
  });
});
