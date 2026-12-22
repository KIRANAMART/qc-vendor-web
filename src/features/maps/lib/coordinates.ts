import { z } from 'zod';
import type { MapPoint } from '../types';

const coordinate = (min: number, max: number) =>
  z
    .string()
    .trim()
    .refine((text) => {
      const value = Number(text);
      return /^\d+(\.\d+)?$/.test(text) && value >= min && value <= max;
    }, 'Put the pin on your shop, inside India');

/** Typed latitude and longitude inside India, same limits as the backend. */
export const latitude = coordinate(6, 38);
export const longitude = coordinate(68, 98);

/** The point two text fields describe, or null while one of them is empty or wrong. */
export function parsePoint(input: { latitude: string; longitude: string }): MapPoint | null {
  const lat = latitude.safeParse(input.latitude);
  const lng = longitude.safeParse(input.longitude);
  return lat.success && lng.success
    ? { latitude: Number(lat.data), longitude: Number(lng.data) }
    : null;
}

const EARTH_RADIUS_M = 6_371_000;
const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** Metres between two points (haversine). */
export function metresBetween(a: MapPoint, b: MapPoint): number {
  const dLat = radians(b.latitude - a.latitude);
  const dLng = radians(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(a.latitude)) * Math.cos(radians(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}
