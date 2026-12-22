import { describe, expect, it } from 'vitest';
import type { DetailName, DetailValues } from '../config/details';
import { toDetailValues } from '../lib/details';
import { indiaDay } from '../lib/format';
import { testApplication } from '../test-application';
import { detailsSchema } from './details';
import { mobileSchema } from './mobile';

const good = toDetailValues(testApplication());

function errorsOf(names: DetailName[], change: Partial<DetailValues>, accountSaved = false) {
  const result = detailsSchema(names, { accountSaved }).safeParse({ ...good, ...change });
  return Object.fromEntries(result.error?.issues.map((i) => [i.path[0], i.message]) ?? []);
}

describe('detailsSchema', () => {
  it('checks only the details of the page', () => {
    expect(errorsOf(['shop_name'], { legal_name: '', pan: 'x' })).toEqual({});
    expect(errorsOf(['shop_name', 'legal_name'], { legal_name: '' })).toEqual({
      legal_name: 'Enter the name on your GST certificate'
    });
  });

  it('explains a GSTIN, PAN, IFSC and pincode that are wrong', () => {
    expect(errorsOf(['gstin'], { gstin: '29ABCDE1234F1Z' }).gstin).toContain('This has 14');
    expect(errorsOf(['pan'], { pan: 'ABCDE12345' }).pan).toBeDefined();
    expect(errorsOf(['bank_ifsc'], { bank_ifsc: 'ABCD1123456' }).bank_ifsc).toContain('zero');
    expect(errorsOf(['pincode'], { pincode: '012345' }).pincode).toBe('Enter 6 digits');
  });

  it('wants 30 days left on a licence', () => {
    const names: DetailName[] = ['fssai_valid_until'];
    expect(errorsOf(names, { fssai_valid_until: indiaDay(30) })).toEqual({});
    expect(errorsOf(names, { fssai_valid_until: indiaDay(29) }).fssai_valid_until).toBe(
      'Needs at least 30 days left'
    );
  });

  it('wants the account number twice, but keeps a saved one when the box is empty', () => {
    const names: DetailName[] = ['bank_account_number', 'bank_account_number_confirmation'];
    expect(errorsOf(names, {})).toEqual({ bank_account_number: 'Enter 9 to 18 digits' });
    expect(errorsOf(names, {}, true)).toEqual({});
    const number = { bank_account_number: '000012344321' };
    expect(errorsOf(names, { ...number, bank_account_number_confirmation: '1' }, true)).toEqual({
      bank_account_number_confirmation: "The two numbers don't match"
    });
    expect(
      errorsOf(names, { ...number, bank_account_number_confirmation: '000012344321' })
    ).toEqual({});
  });
});

describe('mobileSchema', () => {
  it('accepts the usual ways to write a number', () => {
    for (const phone of ['98000 00101', '+91 98000-00101', '919800000101']) {
      expect(mobileSchema.parse({ phone })).toEqual({ phone: '+919800000101' });
    }
    expect(mobileSchema.safeParse({ phone: '12345 67890' }).success).toBe(false);
  });
});
