import type { OwnProfile } from '@/features/profile/types';
import type { DayHours } from '@/lib/opening-hours/calendar';
import type { OwnLocation } from './types';

// Made-up records for the tests of locations and the profile.
export const everyDay = (opens_at: string, closes_at: string): DayHours[] =>
  Array.from({ length: 7 }, (_, i) => ({ weekday: i + 1, mode: 'hours', opens_at, closes_at }));

export const testLocation = (changes: Partial<OwnLocation> = {}): OwnLocation => ({
  id: 'loc_1',
  name: 'JP Nagar',
  building_street: '7, 24th Main Road',
  area: 'JP Nagar',
  pincode: '560078',
  landmark: null,
  latitude: 12.9063,
  longitude: 77.5857,
  contact_name: 'Imran Khan',
  contact_phone: '+919700000554',
  status: 'open',
  switched: null,
  radius_km: 3,
  delivery_minutes: 45,
  hours: everyDay('07:00', '22:00'),
  closures: [],
  now: { within_hours: true, closes_at: null, opens_at: null, closure_name: null },
  open_orders: 0,
  version: 4,
  created_at: '2026-12-01T05:00:00Z',
  updated_at: '2026-12-01T05:00:00Z',
  ...changes
});

export const testProfile = (changes: Partial<OwnProfile> = {}): OwnProfile => ({
  id: 'v_1',
  number: 'VN-000012',
  shop: { name: 'Jayanagar Fresh', phone: '+918000000012', email: 'hello@example.com' },
  sells: ['grocery', 'dairy'],
  delivery_mode: 'own_delivery',
  business: {
    legal_name: 'Shetty Fresh Foods LLP',
    type: 'llp',
    building_street: '18, 11th Main Road',
    area: 'Jayanagar 4th Block',
    pincode: '560011',
    city: {
      id: 'c_1',
      name: 'Bengaluru',
      state: 'Karnataka',
      latitude: 12.9716,
      longitude: 77.5946
    },
    gstin: '29PQRSX5678K1Z2',
    pan: 'PQRSX5678K'
  },
  fssai_licence: { number: '11225999000456', valid_until: '2028-01-15', status: 'valid' },
  drug_licence: null,
  owner: { name: 'Kavya Shetty', phone: '+919800000210', email: 'kavya@example.com' },
  bank_account: {
    name: 'Shetty Fresh Foods LLP',
    account_number: '•••••• 7788',
    ifsc: 'TEST0000000'
  },
  setup: { password_set: true, location_ready: true },
  version: 2,
  updated_at: '2026-12-01T05:00:00Z',
  ...changes
});
