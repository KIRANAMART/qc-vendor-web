import { describe, expect, it } from 'vitest';
import { testProfile } from '@/features/locations/test-data';
import { shopSchema, toShopPayload } from '../schemas/shop';
import type { Licence } from '../types';
import { licenceEnd, licenceWarnings } from './licence';

const TODAY = '2026-12-22';
const licence = (changes: Partial<Licence>): Licence => ({
  number: '11225999000456',
  valid_until: '2027-01-15',
  status: 'ending',
  ...changes
});

describe('licence warnings', () => {
  it('counts the days until it ends', () => {
    const [warning] = licenceWarnings(testProfile({ fssai_licence: licence({}) }), TODAY);
    expect(warning).toMatchObject({
      ended: false,
      title: 'Your FSSAI licence ends in 24 days, on 15 Jan 2027.'
    });
    const last = licenceWarnings(
      testProfile({ drug_licence: licence({ valid_until: TODAY }) }),
      TODAY
    );
    expect(last[0].title).toBe('Your drug licence ends today.');
  });

  it('says that it ended, and nothing for a valid one or one nobody needs', () => {
    const ended = licence({ status: 'ended', valid_until: '2026-12-01' });
    expect(licenceWarnings(testProfile({ fssai_licence: ended }), TODAY)[0]).toMatchObject({
      ended: true,
      title: 'Your FSSAI licence ended on 1 Dec 2026.'
    });
    expect(licenceWarnings(testProfile(), TODAY)).toEqual([]);
    expect(licenceWarnings(testProfile({ fssai_licence: licence({ status: null }) }))).toEqual([]);
    expect(licenceEnd(licence({}), TODAY)).toBe('Ends 15 Jan 2027, in 24 days');
  });
});

describe('shop details', () => {
  const shop = { shop_name: ' Fresh ', contact_phone: '80 0000 0012', contact_email: 'a@b.in' };

  it('accepts a landline and sends +91', () => {
    expect(shopSchema.safeParse(shop).success).toBe(true);
    expect(toShopPayload(shop)).toEqual({
      shop_name: 'Fresh',
      contact_phone: '+918000000012',
      contact_email: 'a@b.in'
    });
  });

  it('refuses short names, short numbers and half emails', () => {
    const issues = shopSchema.safeParse({
      shop_name: 'J',
      contact_phone: '80000',
      contact_email: 'hello@'
    }).error?.issues;
    expect(issues?.map(({ message }) => message)).toEqual([
      'Enter 2 to 60 letters',
      'Enter a 10 digit number',
      'Enter a full email, like name@example.com'
    ]);
  });
});
