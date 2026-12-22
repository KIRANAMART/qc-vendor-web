// In-memory profile and locations of the mock vendors (AUTH_MODE=mock, KAN-321). Made-up data.
// Logins: src/lib/auth/adapters/mock-store.ts. Rules and answers: mock-partners.ts.
import type { components } from '@kiranamart/api-vendor';
import { addDays } from '@/lib/opening-hours/calendar';
import { indiaDay } from '@/lib/format';

type Schemas = components['schemas'];
export type Profile = Schemas['OwnProfileResource'];
export type Location = Schemas['OwnLocationResource'];

/** A location as it is kept: status, hours now and "by me" are worked out for each answer. */
export interface MockLocation extends Omit<Location, 'status' | 'switched' | 'now'> {
  on: boolean;
  switched: { at: string; userId: string; name: string } | null;
}

export interface MockVendor {
  profile: Omit<Profile, 'setup'>;
  locations: MockLocation[];
}

interface MockPartnersState {
  vendors: Map<string, MockVendor>;
  nextId: number;
}

/** Bengaluru. */
export const MOCK_CENTRE = { latitude: 12.9716, longitude: 77.5946 };
/** Another shop in the city has this name. */
export const MOCK_TAKEN_SHOP_NAME = 'Daily Needs Corner';

const SEEDED_AT = '2026-12-04T04:30:00.000Z';
const BANK = { ifsc: 'TEST0000000' };

const week = (opens: string, closes: string): Schemas['DayHoursResource'][] =>
  Array.from({ length: 7 }, (_, i) => ({
    weekday: i + 1,
    mode: 'hours',
    opens_at: opens,
    closes_at: closes
  }));

function profile(
  id: string,
  number: string,
  name: string,
  owner: { name: string; phone: string; email: string | null },
  address: { building_street: string; area: string; pincode: string },
  more: Partial<Profile> = {}
): MockVendor['profile'] {
  return {
    id,
    number,
    shop: { name, phone: owner.phone, email: owner.email ?? 'shop@example.com' },
    sells: ['grocery', 'fruits_vegetables', 'dairy'],
    delivery_mode: 'own_delivery',
    business: {
      legal_name: name,
      type: 'proprietorship',
      ...address,
      city: { id: 'city_blr', name: 'Bengaluru', state: 'Karnataka', ...MOCK_CENTRE },
      gstin: '29ABCDE1234F1Z5',
      pan: 'ABCDE1234F'
    },
    fssai_licence: { number: '11225999000456', valid_until: '2028-06-30', status: 'valid' },
    drug_licence: null,
    owner,
    bank_account: { ...BANK, name: owner.name, account_number: '•••••• 4321' },
    version: 1,
    updated_at: SEEDED_AT,
    ...more
  };
}

const location = (
  id: string,
  name: string,
  address: Pick<Location, 'building_street' | 'area' | 'pincode' | 'latitude' | 'longitude'>,
  more: Partial<MockLocation> = {}
): MockLocation => ({
  id,
  name,
  ...address,
  landmark: null,
  contact_name: 'Ramesh Sharma',
  contact_phone: '+919845012101',
  radius_km: null,
  delivery_minutes: null,
  hours: null,
  closures: [],
  open_orders: 0,
  version: 1,
  created_at: SEEDED_AT,
  updated_at: SEEDED_AT,
  on: false,
  switched: null,
  ...more
});

function seed(): MockPartnersState {
  const today = indiaDay();
  const sharma: MockVendor = {
    profile: profile(
      'v_sharma',
      'VN-000012',
      'Sharma Kirana',
      { name: 'Ramesh Sharma', phone: '+919845012101', email: 'ramesh@sharmakirana.in' },
      { building_street: '18, 11th Main Road', area: 'Jayanagar 4th Block', pincode: '560011' }
    ),
    locations: [
      location(
        'loc_jayanagar',
        'Jayanagar 4th Block',
        {
          building_street: '18, 11th Main Road',
          area: 'Jayanagar 4th Block',
          pincode: '560011',
          latitude: 12.9279,
          longitude: 77.5838
        },
        {
          landmark: 'Opposite the bus stand',
          radius_km: 3,
          delivery_minutes: 45,
          // Open round the clock, so the screens look the same at any time of the day.
          hours: week('08:00', '21:00').map((day) => ({
            ...day,
            mode: 'all_day',
            opens_at: null,
            closes_at: null
          })),
          closures: [
            { name: 'Republic Day', starts_on: addDays(today, 35), ends_on: addDays(today, 35) },
            { name: 'Family function', starts_on: addDays(today, 52), ends_on: addDays(today, 53) }
          ],
          open_orders: 2,
          on: true,
          switched: { at: SEEDED_AT, userId: 'vu_1', name: 'Ramesh Sharma' }
        }
      ),
      location(
        'loc_jpnagar',
        'JP Nagar',
        {
          building_street: '7, 24th Main Road',
          area: 'JP Nagar',
          pincode: '560078',
          latitude: 12.9063,
          longitude: 77.5857
        },
        {
          radius_km: 2.5,
          delivery_minutes: 40,
          hours: week('08:00', '21:00'),
          open_orders: 1,
          switched: { at: '2026-12-20T08:40:00.000Z', userId: 'vu_1', name: 'Ramesh Sharma' }
        }
      ),
      location('loc_banashankari', 'Banashankari', {
        building_street: '112, Outer Ring Road',
        area: 'Banashankari 2nd Stage',
        pincode: '560070',
        latitude: 12.9255,
        longitude: 77.5468
      })
    ]
  };
  const fresh: MockVendor = {
    profile: profile(
      'v_fresh',
      'VN-000043',
      'Fresh Mart',
      { name: 'Anil Kumar', phone: '+919000000003', email: null },
      { building_street: '40, 100 Feet Road', area: 'Indiranagar', pincode: '560038' }
    ),
    locations: []
  };
  const dark: MockVendor = {
    profile: profile(
      'v_dark',
      'VN-000051',
      'Green Basket',
      { name: 'Farah Ali', phone: '+919000000004', email: 'farah@example.com' },
      { building_street: '5, Church Street', area: 'Ashok Nagar', pincode: '560001' },
      {
        delivery_mode: 'dark_store_stock',
        fssai_licence: {
          number: '11226999000123',
          valid_until: addDays(today, 24),
          status: 'ending'
        }
      }
    ),
    locations: [
      location(
        'loc_church',
        'Church Street',
        {
          building_street: '5, Church Street',
          area: 'Ashok Nagar',
          pincode: '560001',
          latitude: 12.9751,
          longitude: 77.6045
        },
        { contact_name: 'Farah Ali', contact_phone: '+919000000004' }
      )
    ]
  };
  return {
    vendors: new Map([
      ['v_sharma', sharma],
      ['v_fresh', fresh],
      ['v_dark', dark]
    ]),
    nextId: 1
  };
}

const globalState = globalThis as unknown as { qcPartnersMock?: MockPartnersState };

export function mockPartnersState(): MockPartnersState {
  globalState.qcPartnersMock ??= seed();
  return globalState.qcPartnersMock;
}

/** Tests only: start again from the seeded vendors. */
export function resetMockPartners(): void {
  globalState.qcPartnersMock = seed();
}
