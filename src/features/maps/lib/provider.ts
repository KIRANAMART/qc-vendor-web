export interface GoogleMapSettings {
  /** Public by design: Google accepts it only from our websites. */
  browserKey: string;
  mapId: string;
}

/**
 * What a server page hands to the browser. `none`: no map, the position is typed. `fake`: a drawn map
 * for local work and tests. `google`: Google Maps (KAN-325). Never put the server key in here.
 */
export type MapConfig =
  | { provider: 'none' }
  | { provider: 'fake' }
  | {
      provider: 'google';
      google: GoogleMapSettings;
      /** The server key for the address search is there (POST /api/places/*). */
      addressSearch: boolean;
    };

type Env = Record<string, string | undefined>;

/** Google's own id for maps without a style; its pins (advanced markers) need a map id. */
const DEFAULT_MAP_ID = 'DEMO_MAP_ID';

/** Read on the server at request time, so one image works in every environment. */
export function mapConfig(env: Env = process.env): MapConfig {
  const browserKey = env.GOOGLE_MAPS_BROWSER_KEY?.trim();
  if (env.MAP_PROVIDER === 'google' && browserKey) {
    return {
      provider: 'google',
      google: { browserKey, mapId: env.GOOGLE_MAPS_MAP_ID?.trim() || DEFAULT_MAP_ID },
      addressSearch: Boolean(env.GOOGLE_MAPS_SERVER_KEY?.trim())
    };
  }
  // Streets on the fake map are not real, so nobody may place a real shop with it.
  if (env.MAP_PROVIDER === 'fake' && env.APP_ENV !== 'production') return { provider: 'fake' };
  return { provider: 'none' };
}
