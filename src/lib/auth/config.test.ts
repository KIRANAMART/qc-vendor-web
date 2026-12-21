import { describe, expect, it } from 'vitest';
import { getAuthMode, safeNextPath } from './config';

describe('auth config', () => {
  it('defaults to mock and refuses mock in production', () => {
    expect(getAuthMode({})).toBe('mock');
    expect(getAuthMode({ AUTH_MODE: 'laravel', APP_ENV: 'production' })).toBe('laravel');
    expect(() => getAuthMode({ APP_ENV: 'production' })).toThrow(/not allowed/);
    expect(() => getAuthMode({ AUTH_MODE: 'other' })).toThrow(/AUTH_MODE/);
  });

  it('keeps ?next= inside the portal', () => {
    expect(safeNextPath('/staff?q=a')).toBe('/staff?q=a');
    expect(safeNextPath('https://evil.test')).toBe('/');
    expect(safeNextPath('//evil.test')).toBe('/');
    expect(safeNextPath('/\\evil.test')).toBe('/');
    expect(safeNextPath(null, '/orders')).toBe('/orders');
  });
});
