// Weekly hours + closed days => open now, and when orders start again. Indian time, whatever the
// clock of the device says. Same rules as OpeningCalendar in qc-backend.
import type { components } from '@kiranamart/api-vendor';

export type DayHours = components['schemas']['DayHoursResource'];
export type ClosedDays = components['schemas']['OwnLocationResource']['closures'][number];

/** A minute of an Indian day. 1440 = midnight at the end of it. */
export interface Moment {
  day: string;
  minute: number;
}

export interface OpeningState {
  within: boolean;
  /** When orders start again; null while open, or when no day is open. */
  opens: Moment | null;
  /** The closed day of today. */
  closure: ClosedDays | null;
}

const DAY = 1440;
/** Closed days last up to 30 days each and can follow each other for a year. */
const LOOK_AHEAD_DAYS = 410;

export const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));

export const timeOf = (minute: number) =>
  `${String(Math.floor(minute / 60) % 24).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;

export function addDays(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** 1 = Monday to 7 = Sunday. */
export const weekdayOf = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay() || 7;

export function indiaMoment(now: Date): Moment {
  const india = new Date(now.getTime() + 330 * 60_000).toISOString();
  return { day: india.slice(0, 10), minute: minutesOf(india.slice(11, 16)) };
}

export const toIso = ({ day, minute }: Moment) =>
  new Date(Date.parse(`${day}T00:00:00+05:30`) + minute * 60_000).toISOString();

/** From and to of one weekday, or null when it is closed. */
export function periodOf(hours: DayHours | undefined): { from: number; to: number } | null {
  if (!hours || hours.mode === 'closed') return null;
  if (hours.mode === 'all_day') return { from: 0, to: DAY };
  return {
    from: minutesOf(hours.opens_at ?? '00:00'),
    to: minutesOf(hours.closes_at ?? '00:00') || DAY
  };
}

export function openingState(hours: DayHours[], closures: ClosedDays[], now: Date): OpeningState {
  const closureOn = (day: string) =>
    closures.find((c) => c.starts_on <= day && day <= c.ends_on) ?? null;
  const periodOn = (day: string) =>
    closureOn(day) ? null : periodOf(hours.find((h) => h.weekday === weekdayOf(day)));

  const { day: today, minute } = indiaMoment(now);
  const closure = closureOn(today);
  const period = periodOn(today);
  if (period && minute >= period.from && minute < period.to) {
    return { within: true, opens: null, closure };
  }
  for (let i = 0; i <= LOOK_AHEAD_DAYS; i++) {
    const day = addDays(today, i);
    const next = periodOn(day);
    if (next && (i > 0 || next.from > minute)) {
      return { within: false, opens: { day, minute: next.from }, closure };
    }
  }
  return { within: false, opens: null, closure };
}

/** "at 08:00", "tomorrow at 07:00", "on Sat 26 Dec at 07:00" */
export function whenText({ day, minute }: Moment, now: Date): string {
  const { day: today } = indiaMoment(now);
  const time = `at ${timeOf(minute)}`;
  if (day === today) return time;
  if (day === addDays(today, 1)) return `tomorrow ${time}`;
  const date = new Date(`${day}T00:00:00Z`);
  const part = (options: Intl.DateTimeFormatOptions) =>
    date.toLocaleDateString('en-GB', { ...options, timeZone: 'UTC' });
  return `on ${part({ weekday: 'short' })} ${part({ day: 'numeric' })} ${part({ month: 'short' })} ${time}`;
}
