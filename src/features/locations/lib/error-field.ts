import type { LocationValues } from './values';

export type ErrorField = Exclude<keyof LocationValues, 'hours'> | `hours[${number}]`;

const FIELDS: readonly string[] = [
  'name',
  'building_street',
  'area',
  'pincode',
  'landmark',
  'contact_name',
  'contact_phone',
  'latitude',
  'longitude',
  'radius_km',
  'delivery_minutes',
  'closures'
] satisfies (keyof LocationValues)[];

/** The field of the form that shows a message of the server: "hours.1.closes_at" -> "hours[1]". */
export function fieldOf(serverField: string): ErrorField | null {
  const [name, index] = serverField.split('.');
  if (name === 'hours') return `hours[${Number(index ?? 0)}]`;
  // The pin is one thing on the map.
  if (name === 'longitude') return 'latitude';
  return FIELDS.includes(name) ? (name as ErrorField) : null;
}
