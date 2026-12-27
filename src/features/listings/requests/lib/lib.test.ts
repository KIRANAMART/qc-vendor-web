import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ProductRequest, RequestListItem } from '../../types';
import { testRules, testValues } from '../test-data';
import { barcodeProblem } from './barcode';
import { requestFieldOf } from './error-field';
import { historyOf } from './history';
import { becameText, newSizesText } from './new-sizes';
import { nextStep } from './next-step';
import { photoProblem } from './photo-file';
import { toBody, valuesOf } from './values';

afterEach(() => vi.unstubAllGlobals());

const REQUEST: ProductRequest = {
  id: 'r1',
  number: 'NP-000218',
  status: 'rejected',
  name: 'Green Tea',
  brand_name: null,
  unbranded: true,
  category: { id: 'flours', path: ['Main', 'flours'], food: true, medicine: false },
  attributes: [],
  sold_as: 'packed',
  food_type: 'veg',
  storage: null,
  shelf_life: 365,
  country_of_origin: 'in',
  label: { maker: 'Hill Farm', care: null, fssai: null, ingredients: null },
  sizes: [
    {
      id: 's1',
      size: 0.5,
      unit: 'kg',
      label: '500 g',
      mrp_paise: 16050,
      barcode: null,
      became: { pack_size_id: 'p1', label: '500 g', new: false }
    },
    {
      id: 's2',
      size: 1,
      unit: 'kg',
      label: '1 kg',
      mrp_paise: 30000,
      barcode: null,
      became: { pack_size_id: 'p2', label: '1 kg', new: true }
    }
  ],
  photos: [{ id: 'ph_1', kind: 'front', file_name: 'f.jpg', url: 'x', width: 900, height: 900 }],
  location_ids: ['loc_1', 'loc_gone'],
  vendor_note: null,
  sent_at: '2026-12-19T04:10:00Z',
  sent_by: 'Ramesh Sharma',
  decided_at: '2026-12-20T04:45:00Z',
  decision: 'rejected',
  reject_reason: 'photos_not_usable',
  message: 'Blurred.',
  product: null,
  listings: [],
  withdrawn_at: null,
  withdrawn_by: null,
  previous: null,
  next: null,
  can_send_again: true
};

describe('toBody', () => {
  it('sends numbers, paise and the front photo first', () => {
    expect(toBody(testValues(), testRules())).toEqual({
      name: 'Ragi Flour',
      brand_name: 'Hill Farm',
      category_id: 'flours',
      sold_as: 'packed',
      food_type: 'veg',
      shelf_life: 180,
      storage: 'chilled',
      country_of_origin: 'in',
      label: { maker: null, care: null, fssai: null, ingredients: null },
      sizes: [{ size: 500, unit: 'g', mrp_paise: 4800, barcode: '8901000000316' }],
      photos: [
        { kind: 'front', upload_id: 'up_1' },
        { kind: 'back', upload_id: 'up_2' }
      ],
      location_ids: ['loc_1']
    });
  });

  it('leaves out what is not asked', () => {
    const loose = toBody(
      testValues({ sold_as: 'loose', unbranded: true }),
      testRules({ dark: true })
    );
    expect(loose).toMatchObject({ unbranded: true, sizes: [{ size: 500 }] });
    expect(loose).not.toHaveProperty('brand_name');
    expect(loose).not.toHaveProperty('label');
    expect(loose).not.toHaveProperty('location_ids');
    expect(loose.sizes[0]).not.toHaveProperty('barcode');
    expect(loose.photos[1].kind).toBe('other');

    const medicine = toBody(
      testValues({ category_id: 'cough_cold', no_prescription_needed: true, fssai: '1' }),
      testRules()
    );
    expect(medicine).toMatchObject({ no_prescription_needed: true, label: { fssai: null } });
    expect(medicine).not.toHaveProperty('food_type');
    expect(medicine).not.toHaveProperty('shelf_life');
  });

  it('sends the old photos again by their id', () => {
    const values = valuesOf(REQUEST, ['loc_1']);
    expect(values).toMatchObject({ location_ids: ['loc_1'], shelf_life: '365' });
    expect(values.sizes[0]).toEqual({ size: '0.5', unit: 'kg', mrp: '160.50', barcode: '' });
    expect(toBody(values, testRules()).photos).toEqual([{ kind: 'front', photo_id: 'ph_1' }]);
  });
});

describe('answers of the server', () => {
  it.each([
    ['sizes.1.barcode', 'sizes[1].barcode'],
    ['sizes.0.mrp_paise', 'sizes[0].mrp'],
    ['sizes', 'sizes[0].size'],
    ['photos.2.upload_id', 'photos'],
    ['label.fssai', 'fssai'],
    ['location_ids.0', 'location_ids'],
    ['vendor_note', null]
  ])('%s goes to %s', (server, field) => expect(requestFieldOf(server)).toBe(field));

  it('checks the last digit of a barcode', () => {
    expect(barcodeProblem('96385074')).toBeNull();
    expect(barcodeProblem('8901000000316')).toBeNull();
    expect(barcodeProblem('8901000000317')).toMatch('one digit is wrong');
    expect(barcodeProblem('123456789')).toMatch('8, 12, 13 or 14');
  });
});

describe('status texts', () => {
  const item = (changes: Partial<RequestListItem>) =>
    nextStep({
      ...REQUEST,
      sizes: [],
      photo_url: null,
      product_name: null,
      can_send_again: false,
      ...changes
    });

  it('says what comes next', () => {
    expect(item({ can_send_again: true })).toBe('Send again');
    expect(item({ status: 'waiting' })).toBe('We are checking it');
    expect(item({ status: 'approved', product_name: 'Curd' })).toBe('Sold as Curd');
    expect(item({ status: 'approved', product_name: 'green tea' })).toBe('Set price and stock');
    expect(item({})).toBe("Can't be sold here");
  });

  it('tells what became of the sizes', () => {
    expect(newSizesText(REQUEST)).toBe('Your 1 kg size is new in the catalog.');
    expect(REQUEST.sizes.map(becameText)).toEqual(['Same as our 500 g', 'Added as a new size']);
  });

  it('shows the history, newest first', () => {
    expect(historyOf(REQUEST).map(({ title, text }) => `${title} ${text}`)).toEqual([
      'Not approved Photos not usable',
      'Sent by Ramesh Sharma'
    ]);
    const product = { id: 'p', number: 'PR-1', name: 'Tea' };
    expect(
      historyOf({
        ...REQUEST,
        status: 'approved',
        decision: 'added_to_existing',
        product,
        previous: { id: 'r0', number: 'NP-000001' }
      }).map(({ text }) => text)
    ).toEqual(['added to Tea', 'by Ramesh Sharma, after NP-000001']);
  });
});

describe('photoProblem', () => {
  const file = (type = 'image/jpeg', size = 10) =>
    Object.defineProperty(new File(['x'], 'a.jpg', { type }), 'size', { value: size });
  const pixels = (width: number, height: number) =>
    vi.stubGlobal('createImageBitmap', async () => ({ width, height }));

  it('refuses what the backend would refuse', async () => {
    expect(await photoProblem(file('application/pdf'))).toMatch('JPG, PNG or WebP');
    expect(await photoProblem(file('image/png', 11 * 1024 * 1024))).toMatch('limit is 10 MB');
    pixels(2000, 480);
    expect(await photoProblem(file())).toBe('Too small, 480 px. Needs 800 px');
    pixels(800, 800);
    expect(await photoProblem(file())).toBeNull();
    vi.stubGlobal('createImageBitmap', async () => {
      throw new Error('broken');
    });
    expect(await photoProblem(file())).toMatch("can't be opened");
  });
});
