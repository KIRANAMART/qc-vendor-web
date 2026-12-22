import type { MapPoint } from '../types';
import { toPoint } from './projection';

const CORNERS = 72;

/** Points around a circle; the last one is the first again. */
export function circlePath(centre: MapPoint, radiusKm: number): MapPoint[] {
  const metres = radiusKm * 1000;
  const corners = Array.from({ length: CORNERS }, (_, i) => {
    const angle = (2 * Math.PI * i) / CORNERS;
    return toPoint(centre, { x: metres * Math.sin(angle), y: -metres * Math.cos(angle) }, 1);
  });
  return [...corners, corners[0]!];
}
