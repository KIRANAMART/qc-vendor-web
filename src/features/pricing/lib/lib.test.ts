import { describe, expect, it } from 'vitest';
import { readPrice } from '../schemas/price';
import { mrpProblems, mrpRequestSchema } from '../schemas/mrp-request';
import { vendorPrice } from '../test-data';
import { newsOf } from './news';
import { pricePath, productPath } from './paths';
import { isUnusual, percentOff } from './price-math';
import { rowState, rowText } from './row-state';

describe('rupees to paise', () => {
  const limits = { mrp_paise: 1_00_000_00, lowest_price_paise: null, brand: null };
  it.each([
    ['36', 3600],
    ['36.5', 3650],
    ['0.29', 29],
    [' ₹ 1,234.50 ', 123450],
    ['1,00,000', 10_000_000]
  ])('reads %s', (text, paise) => expect(readPrice(text, limits)).toEqual({ paise }));

  it.each(['', '0', '-5', '12.345', '39,50', 'abc', '1e3'])('refuses %j', (text) =>
    expect(readPrice(text, limits).problem).toBe('Enter an amount above 0, like 36.00')
  );
});

describe('limits of a price', () => {
  const limits = { mrp_paise: 3800, lowest_price_paise: 3040, brand: 'Sunrise Spices' };
  it('is never above the MRP', () => {
    expect(readPrice('38', limits)).toEqual({ paise: 3800 });
    expect(readPrice('38.01', limits)).toEqual({
      problem: 'More than the MRP of ₹38.00.',
      aboveMrp: true
    });
  });
  it('is never below what we allow', () => {
    expect(readPrice('30.40', limits)).toEqual({ paise: 3040 });
    expect(readPrice('30.39', limits)).toEqual({
      problem: 'Too low. The lowest price allowed is ₹30.40.',
      aboveMrp: false
    });
  });
});

describe('price math', () => {
  it('rounds the discount down', () => {
    expect(percentOff(23_900, 24_500)).toBe(2);
    expect(percentOff(2_799, 2_800)).toBe(0);
  });
  it('asks above 50%, like the backend', () => {
    expect(isUnusual(4000, 2000)).toBe(false);
    expect(isUnusual(4000, 1999)).toBe(true);
    expect(isUnusual(4000, 6001)).toBe(true);
    expect(isUnusual(null, 1)).toBe(false);
  });
});

describe('what a row says', () => {
  const text = (
    typed: string | undefined,
    overrides = {},
    refused?: { message: string; again: boolean }
  ) => {
    const price = vendorPrice(overrides);
    const edit = typed === undefined ? undefined : { text: typed, refused };
    const state = rowState(price, edit);
    return [state.kind, rowText(price, state)];
  };
  it.each([
    [undefined, {}, 'same', '2% off MRP'],
    [undefined, { price_paise: 24_500, percent_off: 0 }, 'same', 'At MRP'],
    [undefined, { price_paise: 24_499, percent_off: 0 }, 'same', 'Less than 1% off MRP'],
    [undefined, { price_paise: null }, 'same', 'Not on sale without a price'],
    [undefined, { mrp_only: true, price_paise: 24_500 }, 'same', 'Sold at MRP only'],
    [undefined, { mrp_paise: null, price_paise: null }, 'same', 'We add the MRP first'],
    ['235', {}, 'changed', 'Was ₹239.00, now 4% off'],
    ['245', {}, 'changed', 'Was ₹239.00, now at MRP'],
    ['235', { price_paise: null }, 'changed', 'New, 4% off'],
    // Undone by hand.
    ['239', {}, 'same', '2% off MRP'],
    ['', {}, 'same', '2% off MRP']
  ])('%s %j', (typed, overrides, kind, expected) =>
    expect(text(typed, overrides)).toEqual([kind, expected])
  );
  it('keeps the reason of the server until something else is typed', () => {
    const [kind, message] = text('200', {}, { message: 'Too low now', again: false });
    expect([kind, message]).toEqual(['wrong', 'Too low now']);
    // A colleague was faster: the row was loaded again, so the same price can be sent.
    expect(text('200', {}, { message: 'Ravi changed it', again: true })[0]).toBe('changed');
  });
});

describe('request for a new MRP', () => {
  const read = (mrp: string, uploadId = 'up_1') =>
    mrpRequestSchema(24_500).safeParse({ mrp, uploadId });
  it('needs a higher MRP and a photo', () => {
    expect(read('255').data).toEqual({ mrp: 25_500, uploadId: 'up_1' });
    const { error } = read('240', '');
    expect(mrpProblems(error!)).toEqual({
      mrp: 'Must be more than ₹245.00. For a lower MRP, call partner support',
      uploadId: 'Add a photo, so we can check the MRP'
    });
  });
});

describe('news', () => {
  const request = {
    ...vendorPrice().mrp_request!,
    id: 'm1',
    number: 'MR-000031',
    pack_size_id: 'p1',
    mrp_paise: 25_500,
    old_mrp_paise: 24_500,
    sent_at: '',
    sent_by_name: null,
    decided_at: ''
  };
  it('says nothing about a normal price', () => expect(newsOf(vendorPrice())).toBeNull());
  it('tells about the answer to a request, in the words of our staff', () => {
    const news = newsOf(
      vendorPrice({
        mrp_request: {
          ...request,
          status: 'rejected',
          reject_reason: 'Photo is not readable',
          message: 'Please send a sharp photo.'
        }
      })
    );
    expect(news).toMatchObject({ tone: 'error', askAgain: 'l1' });
    expect(news!.text).toBe('Photo is not readable. "Please send a sharp photo."');
  });
  it('tells about a new MRP and about a price we lowered', () => {
    expect(newsOf(vendorPrice({ mrp_paise: 25_500, mrp_went_up: true }))!.title).toBe(
      'Whole Wheat Atta, 5 kg has the new MRP ₹255.00.'
    );
    expect(newsOf(vendorPrice({ changed_by_name: null }))!.tone).toBe('warning');
    expect(newsOf(vendorPrice({ changed_by_name: null, mrp_only: true }))).toBeNull();
  });
});

describe('links', () => {
  it('open one product at its location', () => {
    expect(pricePath({ id: 'l1', location_id: 'loc_1' })).toBe('/prices?listing=l1&location=loc_1');
    expect(pricePath({ id: 'l1', location_id: null })).toBe('/prices?listing=l1');
    expect(productPath({ product: 'Tur Dal', location_id: null })).toBe('/products?q=Tur+Dal');
  });
});
