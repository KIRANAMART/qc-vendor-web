import { addDays, type ClosedDays } from '@/lib/opening-hours/calendar';
import { formatDay } from '@/lib/format';

// Limits of the backend (ClosedDaysInput).
export const MAX_DAYS_AHEAD = 365;
export const MAX_DAYS_LONG = 30;
export const MAX_PLANNED = 50;

const DAY_MS = 86_400_000;

export const lengthOf = ({ starts_on, ends_on }: ClosedDays) =>
  1 + Math.round((Date.parse(ends_on) - Date.parse(starts_on)) / DAY_MS);

/** "26 Jan 2027", "12 to 13 Feb 2027", "30 Dec 2026 to 2 Jan 2027" */
export function daysText({ starts_on, ends_on }: ClosedDays): string {
  if (starts_on === ends_on) return formatDay(starts_on);
  const [day, month, year] = formatDay(starts_on).split(' ');
  const last = formatDay(ends_on);
  // Same month or year: say it once.
  const first = last.endsWith(`${month} ${year}`)
    ? day
    : last.endsWith(year)
      ? `${day} ${month}`
      : `${day} ${month} ${year}`;
  return `${first} to ${last}`;
}

export function overlapping(one: ClosedDays, others: ClosedDays[]): ClosedDays | undefined {
  return others.find((other) => one.starts_on <= other.ends_on && other.starts_on <= one.ends_on);
}

/** What is wrong with new closed days, by field. */
export function closedDaysProblems(
  closure: ClosedDays,
  others: ClosedDays[],
  today: string
): Partial<Record<keyof ClosedDays, string>> & { overlap?: string } {
  const { starts_on, ends_on } = closure;
  const name = closure.name.trim();
  const last = addDays(today, MAX_DAYS_AHEAD);
  const inRange = (day: string) => day >= today && day <= last;
  const range = `Pick a day from today up to ${MAX_DAYS_AHEAD} days ahead`;

  const problems: ReturnType<typeof closedDaysProblems> = {};
  if (name.length < 2 || name.length > 40) problems.name = 'Enter 2 to 40 letters';
  if (!inRange(starts_on)) problems.starts_on = range;
  if (!inRange(ends_on)) problems.ends_on = range;
  if (problems.starts_on || problems.ends_on) return problems;

  if (ends_on < starts_on) problems.ends_on = 'The last day must be the first day or later';
  else if (lengthOf(closure) > MAX_DAYS_LONG)
    problems.ends_on = `Closed days can be at most ${MAX_DAYS_LONG} days long`;
  const other = problems.ends_on ? undefined : overlapping(closure, others);
  if (other) {
    problems.overlap = `${other.name}, ${daysText(other)}, is already in these days. Change the days, or remove that one first.`;
  }
  return problems;
}
