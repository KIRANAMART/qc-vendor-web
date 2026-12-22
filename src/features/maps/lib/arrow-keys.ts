import type { MapPoint } from '../types';
import { toPoint, type Offset } from './projection';

const METRES = 10;
const STEPS: Record<string, Offset> = {
  ArrowUp: { x: 0, y: -METRES },
  ArrowDown: { x: 0, y: METRES },
  ArrowLeft: { x: -METRES, y: 0 },
  ArrowRight: { x: METRES, y: 0 }
};

/** Where an arrow key moves the pin (10 metres), or null for any other key. Same on every map. */
export function moveByKey(from: MapPoint, key: string): MapPoint | null {
  const step = STEPS[key];
  return step ? toPoint(from, step, 1) : null;
}
