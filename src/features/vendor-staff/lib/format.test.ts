import { describe, expect, it } from 'vitest';
import { formatDate, formatLastLogin, formatMobile, mobileDigits } from './format';

describe('staff formatting', () => {
  it('shows mobile numbers as 5 + 5 digits', () => {
    expect(formatMobile('+919731045520')).toBe('97310 45520');
    expect(mobileDigits('+919731045520')).toBe('9731045520');
  });

  it('shows dates in India time', () => {
    expect(formatDate('2026-12-04T20:00:00Z')).toBe('05 Dec 2026');
  });

  it('last login: never, today, yesterday or a date', () => {
    const now = new Date('2026-12-21T10:00:00Z');
    expect(formatLastLogin(null, now)).toBe('Never');
    expect(formatLastLogin('2026-12-21T03:10:00Z', now)).toBe('Today 08:40');
    expect(formatLastLogin('2026-12-20T06:00:00Z', now)).toBe('Yesterday');
    expect(formatLastLogin('2026-12-12T06:00:00Z', now)).toBe('12 Dec');
  });
});
