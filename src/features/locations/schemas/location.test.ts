import { describe, expect, it } from 'vitest';
import { toLocationValues, type LocationValues } from '../lib/values';
import { testLocation, testProfile } from '../test-data';
import { locationSchema, type LocationRules } from './location';

const { city } = testProfile().business;
const problems = (changes: Partial<LocationValues>, rules: Partial<LocationRules> = {}) =>
  Object.fromEntries(
    locationSchema({ ownDelivery: true, takesOrders: false, city, savedPin: null, ...rules })
      .safeParse({ ...toLocationValues(testLocation()), ...changes })
      .error?.issues.map(({ path, message }) => [path.join('.'), message]) ?? []
  );
const MYSURU = { latitude: '12.2958', longitude: '76.6394' };
const noArea = { radius_km: '', delivery_minutes: '' };
const noHours = toLocationValues(testLocation({ hours: null })).hours;

describe('locationSchema', () => {
  it('accepts a complete location, and one with only address and pin', () => {
    expect(problems({})).toEqual({});
    expect(problems({ ...noArea, hours: noHours })).toEqual({});
  });

  it('shows the wireframe messages', () => {
    expect(
      problems({
        name: 'B',
        pincode: '5600',
        contact_phone: '98000',
        radius_km: '12',
        delivery_minutes: ''
      })
    ).toEqual({
      name: 'Enter 2 to 60 letters',
      pincode: 'Enter 6 digits',
      contact_phone: 'Enter a 10 digit mobile number',
      radius_km: 'Enter 0.5 to 10',
      delivery_minutes: 'Pick a delivery time'
    });
    expect(problems({ radius_km: '3.25' })).toEqual({ radius_km: 'Enter 0.5 to 10' });
  });

  it('puts the pin in the city, but accepts one that did not move', () => {
    expect(problems(MYSURU).latitude).toBe(
      'This pin is not in Bengaluru. All your locations must be in the city you registered.'
    );
    expect(problems(MYSURU, { savedPin: { latitude: 12.2958, longitude: 76.6394 } })).toEqual({});
    expect(problems({ latitude: '', longitude: '' }).latitude).toBe('Place the pin on your shop');
  });

  it('marks the weekday with wrong hours', () => {
    const { hours } = toLocationValues(testLocation());
    hours[1] = { ...hours[1], opens_at: '22:00', closes_at: '07:00' };
    expect(Object.keys(problems({ hours }))).toEqual(['hours.1']);
  });

  it('a location that takes orders keeps its area and hours', () => {
    expect(Object.keys(problems({ ...noArea, hours: noHours }, { takesOrders: true }))).toEqual([
      'radius_km',
      'delivery_minutes',
      'hours.0'
    ]);
  });

  it('asks for no area or hours when the stock is in our dark stores', () => {
    expect(problems({ radius_km: '99' }, { ownDelivery: false })).toEqual({});
  });
});
