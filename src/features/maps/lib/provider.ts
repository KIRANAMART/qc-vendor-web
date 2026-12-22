/** `none` = no map, the position is typed. `fake` = a drawn map for local work and tests. */
export type MapProviderName = 'none' | 'fake';

type Env = Record<string, string | undefined>;

/** Read on the server at request time, so one image works in every environment. */
export function mapProvider(env: Env = process.env): MapProviderName {
  // Streets on the fake map are not real, so nobody may place a real shop with it.
  return env.MAP_PROVIDER === 'fake' && env.APP_ENV !== 'production' ? 'fake' : 'none';
}
