import type { MapPoint } from '../types';
import { METRES_PER_DEGREE, metresPerLongitude } from './area-bounds';

// Flat projection of the drawn map: good enough for the few kilometres it shows.
export interface Offset {
  x: number;
  y: number;
}

/** Pixels right (x) and down (y) from the middle of the map. */
export function toOffset(origin: MapPoint, point: MapPoint, metresPerPixel: number): Offset {
  return {
    x: ((point.longitude - origin.longitude) * metresPerLongitude(origin)) / metresPerPixel,
    y: ((origin.latitude - point.latitude) * METRES_PER_DEGREE) / metresPerPixel
  };
}

const sixDecimals = (n: number) => Number(n.toFixed(6));

export function toPoint(origin: MapPoint, { x, y }: Offset, metresPerPixel: number): MapPoint {
  return {
    latitude: sixDecimals(origin.latitude - (y * metresPerPixel) / METRES_PER_DEGREE),
    longitude: sixDecimals(origin.longitude + (x * metresPerPixel) / metresPerLongitude(origin))
  };
}
