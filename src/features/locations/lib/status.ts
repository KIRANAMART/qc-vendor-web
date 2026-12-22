import { formatTime } from '@/lib/format';
import { indiaMoment, weekdayOf, whenText } from '@/lib/opening-hours/calendar';
import type { LocationStatus, OwnLocation } from '../types';
import { dayText } from './week';

export const STATUS_LABELS: Record<LocationStatus, string> = {
  open: 'Open',
  closed: 'Closed',
  setup: 'Setup'
};

const missingText = ({ hours, radius_km }: OwnLocation) =>
  `Needs ${[hours ? '' : 'hours', radius_km === null ? 'delivery area' : ''].filter(Boolean).join(' and ')}`;

function switchedText({ switched }: OwnLocation): string {
  if (!switched) return 'Ready, not switched on yet';
  const who = switched.by_me ? 'You' : (switched.by_name?.split(' ')[0] ?? 'KiranaMart');
  const day = new Date(switched.at).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'Asia/Kolkata'
  });
  return `${who} switched it off, ${day}, ${formatTime(switched.at)}`;
}

function hoursText({ hours, now }: OwnLocation, at: Date): string {
  if (!now) return '';
  if (now.within_hours) {
    const today = weekdayOf(indiaMoment(at).day);
    const text = dayText(hours?.find(({ weekday }) => weekday === today));
    return text === 'Open 24 hours' ? text : `${text} today`;
  }
  const opens = now.opens_at ? `Opens ${whenText(indiaMoment(new Date(now.opens_at)), at)}` : '';
  return [now.closure_name ? `Closed for ${now.closure_name}` : '', opens]
    .filter(Boolean)
    .join('. ');
}

/** The line under the status: what it means right now. */
export function statusText(location: OwnLocation, at = new Date()): string {
  if (location.status === 'setup') return missingText(location);
  return location.status === 'open' ? hoursText(location, at) : switchedText(location);
}

/** "The 2 open orders still have to be packed and delivered." Empty without open orders. */
export function openOrdersText(count: number): string {
  if (count === 0) return '';
  return count === 1
    ? 'The 1 open order still has to be packed and delivered.'
    : `The ${count} open orders still have to be packed and delivered.`;
}
