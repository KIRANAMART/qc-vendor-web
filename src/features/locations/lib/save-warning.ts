import { metresBetween } from '@/features/maps/lib/coordinates';
import { indiaMoment, openingState, timeOf, whenText } from '@/lib/opening-hours/calendar';
import type { OwnLocation } from '../types';
import { openOrdersText } from './status';
import type { LocationPayload } from './values';

export interface SaveWarning {
  title: string;
  paragraphs: string[];
  confirm: string;
  /** Orders stop at once. */
  stopsOrders: boolean;
}

/** Moving the pin less than this is only putting it on the door. */
const MOVED_METRES = 100;

const distance = (metres: number) =>
  metres < 1000 ? `${Math.round(metres / 10) * 10} m` : `${(metres / 1000).toFixed(1)} km`;

function areaText(saved: OwnLocation, next: LocationPayload): string | null {
  const moved = metresBetween(saved, next);
  const [from, to] = [saved.radius_km ?? 0, next.radius_km ?? 0];
  if (to < from) {
    return `You go from ${from} km to ${to} km. Customers further away can't order from this location any more.`;
  }
  return moved > MOVED_METRES
    ? `The pin moves ${distance(moved)}. Customers outside the new circle can't order from this location any more.`
    : null;
}

function stopText(saved: OwnLocation, next: LocationPayload, now: Date): string | null {
  const before = openingState(saved.hours ?? [], saved.closures, now);
  const after = openingState(next.hours ?? [], next.closures, now);
  if (!before.within || after.within) return null;
  const time = timeOf(indiaMoment(now).minute);
  const why = after.closure
    ? `Today is closed for ${after.closure.name}`
    : `It is ${time} and that is outside the new opening hours`;
  const again = after.opens ? ` Orders start again ${whenText(after.opens, now)}.` : '';
  return `${why}, so new orders stop now.${again}`;
}

/**
 * What to ask before saving a location that is taking orders: when fewer customers can order, or when
 * orders stop at once (VND-W4). Null = just save.
 */
export function saveWarning(
  saved: OwnLocation | undefined,
  next: LocationPayload,
  now = new Date()
): SaveWarning | null {
  if (saved?.status !== 'open') return null;
  const stops = stopText(saved, next, now);
  const area = areaText(saved, next);
  if (!stops && !area) return null;
  const smaller = (next.radius_km ?? 0) < (saved.radius_km ?? 0);
  return {
    title: stops
      ? 'Stop orders for now?'
      : smaller
        ? 'Deliver to a smaller area?'
        : 'Move the delivery area?',
    paragraphs: [stops, area, openOrdersText(saved.open_orders)].filter(
      (text) => !!text
    ) as string[],
    confirm: stops ? 'Save and stop orders' : smaller ? 'Save smaller area' : 'Save new area',
    stopsOrders: stops !== null
  };
}
