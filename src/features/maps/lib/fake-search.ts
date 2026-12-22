import type { FoundPlace, MapPoint } from '../types';
import { metresBetween } from './coordinates';

const MAX_METRES = 50_000;

const place = (
  id: string,
  street: string,
  area: string,
  city: string,
  pincode: string,
  latitude: number,
  longitude: number
): FoundPlace => ({ id, street, area, city, pincode, point: { latitude, longitude } });

const PLACES = [
  place(
    'orr-bsk',
    '112, Outer Ring Road',
    'Banashankari 2nd Stage',
    'Bengaluru',
    '560070',
    12.9255,
    77.5468
  ),
  place('orr-jpn', '112, Outer Ring Road', 'JP Nagar', 'Bengaluru', '560078', 12.9063, 77.5857),
  place('100ft', '100 Feet Road', 'Indiranagar', 'Bengaluru', '560038', 12.9719, 77.6412),
  place('mysuru', 'Sayyaji Rao Road', 'Devaraja Mohalla', 'Mysuru', '570001', 12.3118, 76.6523)
];

/** A few fixed places for MAP_PROVIDER=fake. Like the real search, only near the vendor's city. */
export async function fakeSearch(query: string, near: MapPoint): Promise<FoundPlace[]> {
  const words = query
    .toLowerCase()
    .split(/[\s,]+/)
    .filter(Boolean);
  return PLACES.filter(({ street, area, city, pincode, point }) => {
    const text = `${street} ${area} ${city} ${pincode}`.toLowerCase();
    return metresBetween(near, point) <= MAX_METRES && words.every((word) => text.includes(word));
  });
}
