import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api/api-error';
import type { ClosedDays } from '@/lib/opening-hours/calendar';
import { everyDay, testLocation, testProfile } from '../test-data';
import { closedDaysProblems, daysText } from './closed-days';
import { fieldOf } from './error-field';
import { blockText, removeBlock } from './remove';
import { saveWarning } from './save-warning';
import { statusText } from './status';
import { addressOf, newLocationValues, toLocationPayload, toLocationValues } from './values';
import { dayProblem, toDayValues, toHours } from './week';

/** Tuesday 22 December 2026, 18:40 in India. */
const NOW = new Date('2026-12-22T18:40:00+05:30');

describe('opening hours of the form', () => {
  it('keeps the week as it was', () => {
    const hours = everyDay('07:00', '00:00');
    expect(toHours(toDayValues(hours))).toEqual(hours);
  });

  it('are not set while no day is open', () => {
    expect(toHours(toDayValues(null))).toBeNull();
  });

  it('must close after they open, and midnight is the end of the day', () => {
    const day = { open: true, all_day: false, opens_at: '22:00', closes_at: '07:00' };
    expect(dayProblem(day)).toMatch(/^Closing time must be after/);
    expect(dayProblem({ ...day, closes_at: '00:00' })).toBeNull();
    expect(dayProblem({ ...day, opens_at: '' })).toBe('Pick an opening time');
    expect(dayProblem({ ...day, open: false })).toBeNull();
  });
});

describe('closed days', () => {
  const today = '2026-12-22';
  const republic = { name: 'Republic Day', starts_on: '2027-01-26', ends_on: '2027-01-26' };
  const problems = (days: Partial<ClosedDays>) =>
    closedDaysProblems(
      { name: 'Repair work', starts_on: '2027-01-10', ends_on: '2027-01-12', ...days },
      [republic],
      today
    );

  it('accepts days ahead that are free', () => {
    expect(problems({})).toEqual({});
    expect(problems({ starts_on: today, ends_on: today })).toEqual({});
  });

  it('refuses a missing name, the past, over a year ahead, backwards and over 30 days', () => {
    expect(problems({ name: ' ' }).name).toBe('Enter 2 to 40 letters');
    expect(problems({ starts_on: '2026-12-21' }).starts_on).toMatch(/from today/);
    expect(problems({ ends_on: '2027-12-23' }).ends_on).toMatch(/365 days/);
    expect(problems({ ends_on: '2027-01-09' }).ends_on).toMatch(/first day or later/);
    expect(problems({ ends_on: '2027-02-09' }).ends_on).toMatch(/30 days/);
  });

  it('names the closed days that are in the way', () => {
    expect(problems({ starts_on: '2027-01-25', ends_on: '2027-01-27' }).overlap).toBe(
      'Republic Day, 26 Jan 2027, is already in these days. Change the days, or remove that one first.'
    );
  });

  it('says month and year once', () => {
    const text = (starts_on: string, ends_on: string) => daysText({ name: '', starts_on, ends_on });
    expect(text('2027-02-12', '2027-02-13')).toBe('12 to 13 Feb 2027');
    expect(text('2027-01-30', '2027-02-02')).toBe('30 Jan to 2 Feb 2027');
    expect(text('2026-12-30', '2027-01-02')).toBe('30 Dec 2026 to 2 Jan 2027');
  });
});

describe('what the form sends', () => {
  it('sends an unchanged location back as it was', () => {
    const saved = testLocation({ landmark: 'Opposite the park' });
    const payload = toLocationPayload(toLocationValues(saved), true);
    expect(saved).toMatchObject(payload);
  });

  it('the first location starts with the address of the application, others only with the contact', () => {
    expect(newLocationValues(testProfile(), true)).toMatchObject({
      name: 'Jayanagar 4th Block',
      pincode: '560011',
      contact_phone: '9800000210'
    });
    expect(newLocationValues(testProfile(), false)).toMatchObject({
      name: '',
      pincode: '',
      contact_name: 'Kavya Shetty'
    });
  });

  it('sends no area or hours when the stock is in our dark stores', () => {
    const payload = toLocationPayload(toLocationValues(testLocation()), false);
    expect(payload).toMatchObject({
      radius_km: null,
      delivery_minutes: null,
      hours: null,
      closures: []
    });
  });

  it('a found address fills only empty boxes', () => {
    const place = {
      id: '1',
      street: '112, Outer Ring Road',
      area: 'Banashankari',
      city: 'Bengaluru',
      pincode: '560070',
      point: { latitude: 12.9, longitude: 77.5 }
    };
    const values = { ...newLocationValues(testProfile(), false), area: 'Typed' };
    expect(addressOf(place, values)).toEqual({
      building_street: '112, Outer Ring Road',
      pincode: '560070'
    });
  });
});

describe('statusText', () => {
  const text = (changes: Parameters<typeof testLocation>[0]) =>
    statusText(testLocation(changes), NOW);
  const now = { within_hours: false, closes_at: null, opens_at: null, closure_name: null };

  it('setup: what is missing', () => {
    expect(text({ status: 'setup', hours: null, radius_km: null })).toBe(
      'Needs hours and delivery area'
    );
    expect(text({ status: 'setup', radius_km: null })).toBe('Needs delivery area');
  });

  it('closed: who switched it off', () => {
    const at = '2026-12-20T08:40:00Z';
    expect(text({ status: 'closed' })).toBe('Ready, not switched on yet');
    expect(text({ status: 'closed', switched: { at, by_me: true, by_name: 'Kavya Shetty' } })).toBe(
      'You switched it off, 20 Dec, 14:10'
    );
    expect(text({ status: 'closed', switched: { at, by_me: false, by_name: 'Imran Khan' } })).toBe(
      'Imran switched it off, 20 Dec, 14:10'
    );
    expect(text({ status: 'closed', switched: { at, by_me: false, by_name: null } })).toMatch(
      /^KiranaMart switched/
    );
  });

  it('open: the hours of today, or when orders start', () => {
    expect(text({})).toBe('07:00 to 22:00 today');
    expect(text({ now: { ...now, opens_at: '2026-12-23T01:30:00Z' } })).toBe(
      'Opens tomorrow at 07:00'
    );
    expect(
      text({ now: { ...now, closure_name: 'Diwali', opens_at: '2026-12-23T01:30:00Z' } })
    ).toBe('Closed for Diwali. Opens tomorrow at 07:00');
  });
});

describe('saveWarning', () => {
  const saved = testLocation({ open_orders: 2 });
  const ask = (changes: object, location = saved) =>
    saveWarning(
      location,
      { ...toLocationPayload(toLocationValues(location), true), ...changes },
      NOW
    );

  it('asks nothing for a bigger area, a small move, or a location that takes no orders', () => {
    expect(ask({ radius_km: 4 })).toBeNull();
    expect(ask({ latitude: saved.latitude + 0.0005 })).toBeNull();
    expect(ask({ radius_km: 1 }, testLocation({ status: 'closed' }))).toBeNull();
    expect(saveWarning(undefined, toLocationPayload(toLocationValues(saved), true))).toBeNull();
  });

  it('asks before a smaller area, and before the pin moves over 100 m', () => {
    expect(ask({ radius_km: 2 })).toMatchObject({
      title: 'Deliver to a smaller area?',
      confirm: 'Save smaller area',
      stopsOrders: false,
      paragraphs: [
        expect.stringContaining('from 3 km to 2 km'),
        'The 2 open orders still have to be packed and delivered.'
      ]
    });
    expect(ask({ latitude: saved.latitude + 0.002 })?.paragraphs[0]).toMatch(/moves 220 m/);
  });

  it('asks before orders stop at once', () => {
    expect(ask({ hours: everyDay('07:00', '17:00') })).toMatchObject({
      title: 'Stop orders for now?',
      stopsOrders: true,
      paragraphs: [
        'It is 18:40 and that is outside the new opening hours, so new orders stop now. Orders start again tomorrow at 07:00.',
        expect.any(String)
      ]
    });
    const closures = [{ name: 'Repair', starts_on: '2026-12-22', ends_on: '2026-12-22' }];
    expect(ask({ closures })?.paragraphs[0]).toMatch(/^Today is closed for Repair/);
    expect(ask({ hours: everyDay('07:00', '19:00') })).toBeNull();
  });
});

describe('removing', () => {
  const conflict = (code: string, more = {}) => new ApiError(409, { code, ...more });

  it('says what has to happen first', () => {
    expect(removeBlock(testLocation())).toEqual({ reason: 'switched_on' });
    expect(removeBlock(testLocation({ status: 'closed' }))).toBeNull();
    expect(blockText(removeBlock(testLocation({ status: 'closed', open_orders: 1 }))!)).toMatch(
      /^1 order is still open/
    );
  });

  it('believes the server over an old list', () => {
    const location = testLocation({ status: 'setup' });
    expect(removeBlock(location, conflict('LOCATION_SWITCHED_ON'))).toEqual({
      reason: 'switched_on'
    });
    expect(removeBlock(location, conflict('LOCATION_HAS_OPEN_ORDERS', { open_orders: 3 }))).toEqual(
      { reason: 'open_orders', count: 3 }
    );
  });
});

it('fieldOf finds the field for a message of the server', () => {
  expect(fieldOf('hours.1.closes_at')).toBe('hours[1]');
  expect(fieldOf('hours')).toBe('hours[0]');
  expect(fieldOf('closures.0.starts_on')).toBe('closures');
  expect(fieldOf('longitude')).toBe('latitude');
  expect(fieldOf('version')).toBeNull();
});
