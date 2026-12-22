import type { FoundPlace, MapPoint } from '@/features/maps/types';
import type { OwnProfile } from '@/features/profile/types';
import type { ClosedDays, DayHours } from '@/lib/opening-hours/calendar';
import type { OwnLocation } from '../types';
import { toDayValues, toHours, type DayValue } from './week';

/** What the form holds: text as typed, so half-typed numbers are possible. */
export interface LocationValues {
  name: string;
  building_street: string;
  area: string;
  pincode: string;
  landmark: string;
  contact_name: string;
  /** 10 digits, without +91. */
  contact_phone: string;
  latitude: string;
  longitude: string;
  radius_km: string;
  /** Kept as text for the select. */
  delivery_minutes: string;
  hours: DayValue[];
  closures: ClosedDays[];
}

/** The body of create and, with the version, of update. */
export interface LocationPayload {
  name: string;
  building_street: string;
  area: string;
  pincode: string;
  landmark: string | null;
  latitude: number;
  longitude: number;
  contact_name: string;
  contact_phone: string;
  radius_km: number | null;
  delivery_minutes: number | null;
  hours: DayHours[] | null;
  closures: ClosedDays[];
}

/** Suggested when the pin of a new location is placed (VND-W4). */
export const SUGGESTED_AREA = { radius_km: '3', delivery_minutes: '45' };

const localPhone = (phone: string) => phone.replace(/^\+91/, '');

/** A new location: contact = the owner; the first one starts with the address of the application. */
export function newLocationValues(profile: OwnProfile, isFirst: boolean): LocationValues {
  const { business, owner } = profile;
  return {
    name: isFirst ? business.area : '',
    building_street: isFirst ? business.building_street : '',
    area: isFirst ? business.area : '',
    pincode: isFirst ? business.pincode : '',
    landmark: '',
    contact_name: owner?.name ?? '',
    contact_phone: localPhone(owner?.phone ?? ''),
    latitude: '',
    longitude: '',
    radius_km: '',
    delivery_minutes: '',
    hours: toDayValues(null),
    closures: []
  };
}

export function toLocationValues(location: OwnLocation): LocationValues {
  return {
    name: location.name,
    building_street: location.building_street,
    area: location.area,
    pincode: location.pincode,
    landmark: location.landmark ?? '',
    contact_name: location.contact_name,
    contact_phone: localPhone(location.contact_phone),
    ...pinValues(location),
    radius_km: location.radius_km?.toString() ?? '',
    delivery_minutes: location.delivery_minutes?.toString() ?? '',
    hours: toDayValues(location.hours),
    closures: location.closures
  };
}

export const pinValues = ({ latitude, longitude }: MapPoint) => ({
  latitude: String(latitude),
  longitude: String(longitude)
});

/** The address of a search hit, only for the boxes that are still empty. */
export function addressOf(
  place: FoundPlace,
  values: LocationValues
): Partial<Pick<LocationValues, 'building_street' | 'area' | 'pincode'>> {
  return {
    ...(values.building_street.trim() || !place.street ? {} : { building_street: place.street }),
    ...(values.area.trim() || !place.area ? {} : { area: place.area }),
    ...(values.pincode.trim() || !place.pincode ? {} : { pincode: place.pincode })
  };
}

/** `ownDelivery` false = stock in our dark stores: no area, hours or closed days. */
export function toLocationPayload(values: LocationValues, ownDelivery: boolean): LocationPayload {
  return {
    name: values.name.trim(),
    building_street: values.building_street.trim(),
    area: values.area.trim(),
    pincode: values.pincode.trim(),
    landmark: values.landmark.trim() || null,
    latitude: Number(values.latitude),
    longitude: Number(values.longitude),
    contact_name: values.contact_name.trim(),
    contact_phone: `+91${values.contact_phone.replace(/[\s-]/g, '')}`,
    radius_km: ownDelivery && values.radius_km ? Number(values.radius_km) : null,
    delivery_minutes:
      ownDelivery && values.delivery_minutes ? Number(values.delivery_minutes) : null,
    hours: ownDelivery ? toHours(values.hours) : null,
    closures: ownDelivery
      ? values.closures.map(({ name, starts_on, ends_on }) => ({ name, starts_on, ends_on }))
      : []
  };
}
