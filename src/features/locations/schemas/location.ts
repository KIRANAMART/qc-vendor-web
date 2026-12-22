import { z } from 'zod';
import { metresBetween, parsePoint } from '@/features/maps/lib/coordinates';
import type { MapPoint } from '@/features/maps/types';
import type { LocationValues } from '../lib/values';
import { dayProblem } from '../lib/week';

/** All locations of a vendor are in its city: this far from the centre at most. */
export const CITY_REACH_KM = 50;

export interface LocationRules {
  /** False with stock in our dark stores: no area and no hours. */
  ownDelivery: boolean;
  /** It is switched on, so the area and the hours can't be emptied. */
  takesOrders: boolean;
  city: (MapPoint & { name: string }) | null;
  /** A pin that did not move stays valid. */
  savedPin: MapPoint | null;
}

const text = (min: number, max: number, message: string) =>
  z.string().trim().min(min, message).max(max, message);

const fields = z.object({
  name: text(2, 60, 'Enter 2 to 60 letters'),
  building_street: text(2, 160, 'Enter the building and street'),
  area: text(2, 60, 'Enter the area'),
  pincode: z
    .string()
    .trim()
    .regex(/^[1-9]\d{5}$/, 'Enter 6 digits'),
  landmark: text(0, 80, 'Use up to 80 letters'),
  contact_name: text(2, 120, 'Enter a name'),
  contact_phone: z
    .string()
    .refine(
      (phone) => /^[6-9]\d{9}$/.test(phone.replace(/[\s-]/g, '')),
      'Enter a 10 digit mobile number'
    )
});

type Problem = [path: (string | number)[], message: string];

function pinProblems(values: LocationValues, { city, savedPin }: LocationRules): Problem[] {
  const pin = parsePoint(values);
  if (!pin) {
    return [
      [
        ['latitude'],
        values.latitude || values.longitude
          ? 'Put the pin on your shop, inside India'
          : 'Place the pin on your shop'
      ]
    ];
  }
  const moved = pin.latitude !== savedPin?.latitude || pin.longitude !== savedPin.longitude;
  return city && moved && metresBetween(city, pin) > CITY_REACH_KM * 1000
    ? [
        [
          ['latitude'],
          `This pin is not in ${city.name}. All your locations must be in the city you registered.`
        ]
      ]
    : [];
}

const isRadius = (radius: string) =>
  /^\d{1,2}(\.\d)?$/.test(radius) && Number(radius) >= 0.5 && Number(radius) <= 10;

function deliveryProblems(values: LocationValues, { takesOrders }: LocationRules): Problem[] {
  const { radius_km: radius, delivery_minutes: minutes } = values;
  const problems: Problem[] = [];
  const needed = takesOrders || radius !== '' || minutes !== '';
  if (needed && !isRadius(radius)) problems.push([['radius_km'], 'Enter 0.5 to 10']);
  if (needed && minutes === '') problems.push([['delivery_minutes'], 'Pick a delivery time']);
  values.hours.forEach((day, i) => {
    const problem = dayProblem(day);
    if (problem) problems.push([['hours', i], problem]);
  });
  if (takesOrders && values.hours.every(({ open }) => !open)) {
    problems.push([
      ['hours', 0],
      'This location takes orders, so at least one day must be open. Or switch it off first.'
    ]);
  }
  return problems;
}

/** Rules of the add and edit form, same as the backend's LocationRequest and LocationRules. */
export const locationSchema = (rules: LocationRules) =>
  z.custom<LocationValues>().superRefine((values, ctx) => {
    for (const issue of fields.safeParse(values).error?.issues ?? []) {
      ctx.addIssue({ code: 'custom', path: issue.path, message: issue.message });
    }
    const problems = [
      ...pinProblems(values, rules),
      ...(rules.ownDelivery ? deliveryProblems(values, rules) : [])
    ];
    for (const [path, message] of problems) ctx.addIssue({ code: 'custom', path, message });
  });
