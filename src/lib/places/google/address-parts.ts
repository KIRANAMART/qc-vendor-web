import type { FoundPlace } from '@/features/maps/types';

export interface AddressPart {
  text: string;
  types: string[];
}

/** What people in Indian cities call the area, best first. */
const AREA_TYPES = ['sublocality_level_1', 'sublocality', 'neighborhood', 'locality'];

// Same limits as the location form.
const MAX_STREET = 160;
const MAX_AREA = 60;

/** "112, Outer Ring Road", area and pincode, for the empty boxes of the form. */
export function addressFrom(parts: AddressPart[]): Omit<FoundPlace, 'point'> {
  const first = (...types: string[]) =>
    types.map((type) => parts.find((p) => p.text && p.types.includes(type))?.text).find(Boolean);

  const route = first('route');
  const street = [
    first('premise'),
    first('street_number'),
    route && !/^unnamed road$/i.test(route) ? route : null
  ]
    .filter(Boolean)
    .join(', ');
  const pincode = first('postal_code')?.replace(/\s/g, '') ?? '';
  return {
    street: street.slice(0, MAX_STREET) || null,
    area: first(...AREA_TYPES)?.slice(0, MAX_AREA) ?? null,
    pincode: /^[1-9]\d{5}$/.test(pincode) ? pincode : null
  };
}
