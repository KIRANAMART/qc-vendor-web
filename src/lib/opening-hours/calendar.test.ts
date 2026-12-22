import { describe, expect, it } from 'vitest';
import { indiaMoment, openingState, toIso, whenText, type DayHours } from './calendar';

/** Tuesday 22 December 2026 in India. */
const at = (time: string) => new Date(`2026-12-22T${time}:00+05:30`);
const week = (opens_at: string, closes_at: string): DayHours[] =>
  Array.from({ length: 7 }, (_, i) => ({ weekday: i + 1, mode: 'hours', opens_at, closes_at }));

describe('openingState', () => {
  it('is open from the first minute until just before the last', () => {
    const hours = week('07:00', '22:00');
    expect(openingState(hours, [], at('06:59')).opens).toEqual({ day: '2026-12-22', minute: 420 });
    expect(openingState(hours, [], at('07:00')).within).toBe(true);
    expect(openingState(hours, [], at('21:59')).within).toBe(true);
    expect(openingState(hours, [], at('22:00')).opens).toEqual({ day: '2026-12-23', minute: 420 });
  });

  it('00:00 as closing time is midnight at the end of the day', () => {
    expect(openingState(week('18:00', '00:00'), [], at('23:59')).within).toBe(true);
  });

  it('skips closed weekdays and closed days', () => {
    const hours = week('07:00', '22:00').map((day): DayHours =>
      day.weekday === 4 ? { weekday: 4, mode: 'closed', opens_at: null, closes_at: null } : day
    );
    const closure = { name: 'Repair', starts_on: '2026-12-22', ends_on: '2026-12-23' };
    expect(openingState(hours, [closure], at('12:00'))).toEqual({
      within: false,
      opens: { day: '2026-12-25', minute: 420 },
      closure
    });
  });

  it('knows no opening when every day is closed', () => {
    expect(openingState([], [], at('12:00'))).toEqual({
      within: false,
      opens: null,
      closure: null
    });
  });
});

describe('Indian time', () => {
  it('does not depend on the clock of the device', () => {
    const moment = indiaMoment(new Date('2026-12-21T19:30:00Z'));
    expect(moment).toEqual({ day: '2026-12-22', minute: 60 });
    expect(toIso(moment)).toBe('2026-12-21T19:30:00.000Z');
  });

  it('says when orders start again', () => {
    const now = at('23:00');
    expect(whenText({ day: '2026-12-22', minute: 1410 }, now)).toBe('at 23:30');
    expect(whenText({ day: '2026-12-23', minute: 420 }, now)).toBe('tomorrow at 07:00');
    expect(whenText({ day: '2026-12-26', minute: 420 }, now)).toBe('on Sat 26 Dec at 07:00');
  });
});
