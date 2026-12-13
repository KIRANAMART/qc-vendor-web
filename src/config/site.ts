// Portal settings read from env vars AT RUNTIME (not at build time), so one Docker image
// can be promoted unchanged from dev to staging to prod (doc 10: immutable image tags).

export type SiteConfig = {
  name: string;
  description: string;
  /** Public origin without trailing slash, e.g. https://vendor.kiranamart.in */
  url: string;
};

type Env = Record<string, string | undefined>;

const DEFAULT_URL = 'http://localhost:3000';

export function getSiteConfig(env: Env = process.env): SiteConfig {
  return {
    name: 'KiranaMart Vendor',
    description: 'Vendor portal: manage your KiranaMart orders and inventory.',
    url: normaliseUrl(env.SITE_URL)
  };
}

function normaliseUrl(value: string | undefined): string {
  if (!value) return DEFAULT_URL;
  try {
    return new URL(value).origin;
  } catch {
    return DEFAULT_URL;
  }
}
