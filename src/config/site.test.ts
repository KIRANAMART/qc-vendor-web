import { describe, expect, it } from 'vitest';
import { getSiteConfig } from './site';

describe('getSiteConfig', () => {
  it('uses SITE_URL as the origin, without path or trailing slash', () => {
    expect(getSiteConfig({ SITE_URL: 'https://vendor.example.test/some/path/' }).url).toBe(
      'https://vendor.example.test'
    );
  });

  it('falls back to localhost when SITE_URL is missing or invalid', () => {
    expect(getSiteConfig({}).url).toBe('http://localhost:3000');
    expect(getSiteConfig({ SITE_URL: 'not a url' }).url).toBe('http://localhost:3000');
  });
});
