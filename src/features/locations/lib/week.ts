import { minutesOf, timeOf, type DayHours } from '@/lib/opening-hours/calendar';

export const WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday'
] as const;

/** One day in the form. A day that is not open keeps its times, in case it is ticked again. */
export interface DayValue {
  open: boolean;
  all_day: boolean;
  opens_at: string;
  closes_at: string;
}

const QUARTERS = Array.from({ length: 96 }, (_, i) => timeOf(i * 15));

/** "00:00" to "23:45" */
export const OPENING_TIMES = QUARTERS;
/** "00:15" to "23:45", then midnight at the end of the day. */
export const CLOSING_TIMES = [...QUARTERS.slice(1), '00:00'];

const CLOSED: DayValue = { open: false, all_day: false, opens_at: '', closes_at: '' };

export function toDayValues(hours: DayHours[] | null): DayValue[] {
  return WEEKDAYS.map((_, i) => {
    const day = hours?.find(({ weekday }) => weekday === i + 1);
    if (!day) return { ...CLOSED };
    return {
      open: day.mode !== 'closed',
      all_day: day.mode === 'all_day',
      opens_at: day.opens_at ?? '',
      closes_at: day.closes_at ?? ''
    };
  });
}

/** Null when no day is open: the hours are not set yet. */
export function toHours(days: DayValue[]): DayHours[] | null {
  if (days.every(({ open }) => !open)) return null;
  return days.map((day, i) => {
    const mode = !day.open ? 'closed' : day.all_day ? 'all_day' : 'hours';
    return {
      weekday: i + 1,
      mode,
      opens_at: mode === 'hours' ? day.opens_at : null,
      closes_at: mode === 'hours' ? day.closes_at : null
    };
  });
}

/** What is wrong with one day, or null. */
export function dayProblem({ open, all_day, opens_at, closes_at }: DayValue): string | null {
  if (!open || all_day) return null;
  if (!opens_at) return 'Pick an opening time';
  if (!closes_at) return 'Pick a closing time';
  return closes_at !== '00:00' && minutesOf(closes_at) <= minutesOf(opens_at)
    ? 'Closing time must be after opening time. For the whole night use 24 h.'
    : null;
}

/** "07:00 to 22:00", "Open 24 hours", "Closed all day" */
export function dayText(day: DayHours | undefined): string {
  if (!day || day.mode === 'closed') return 'Closed all day';
  return day.mode === 'all_day' ? 'Open 24 hours' : `${day.opens_at} to ${day.closes_at}`;
}
