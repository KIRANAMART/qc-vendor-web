import { describe, expect, it } from 'vitest';
import { moveByKey } from './arrow-keys';
import { metresBetween, parsePoint } from './coordinates';
import { circlePath } from './circle-path';
import { fakePlaces } from './fake-places';
import { toOffset, toPoint } from './projection';
import { mapConfig } from './provider';

const BENGALURU = { latitude: 12.9716, longitude: 77.5946 };

describe('map helpers', () => {
  it('refuses the drawn map in production', () => {
    expect(mapConfig({ MAP_PROVIDER: 'fake', APP_ENV: 'dev' }).provider).toBe('fake');
    expect(mapConfig({ MAP_PROVIDER: 'fake', APP_ENV: 'production' }).provider).toBe('none');
    expect(mapConfig({}).provider).toBe('none');
  });

  it('Google needs its browser key, and the search its secret key', () => {
    const google = { MAP_PROVIDER: 'google', GOOGLE_MAPS_BROWSER_KEY: 'browser-key' };
    expect(mapConfig({ MAP_PROVIDER: 'google', GOOGLE_MAPS_SERVER_KEY: 's' })).toEqual({
      provider: 'none'
    });
    expect(mapConfig(google)).toEqual({
      provider: 'google',
      google: { browserKey: 'browser-key', mapId: 'DEMO_MAP_ID' },
      addressSearch: false
    });
    const all = mapConfig({ ...google, GOOGLE_MAPS_SERVER_KEY: 'server-secret' });
    expect(all).toMatchObject({ addressSearch: true });
    expect(JSON.stringify(all)).not.toContain('server-secret');
  });

  it('a circle path is closed and keeps its distance', () => {
    const path = circlePath(BENGALURU, 3);
    expect(path.at(-1)).toEqual(path[0]);
    for (const corner of path) {
      const away = metresBetween(BENGALURU, corner);
      expect(Math.abs(away - 3000)).toBeLessThan(15);
    }
  });

  it('reads two typed numbers as a point inside India', () => {
    expect(parsePoint({ latitude: ' 12.9716', longitude: '77.5946' })).toEqual(BENGALURU);
    expect(parsePoint({ latitude: '12.9716', longitude: '' })).toBeNull();
    expect(parsePoint({ latitude: '77.5946', longitude: '12.9716' })).toBeNull();
  });

  it('goes from a point to pixels and back', () => {
    const point = { latitude: 12.98, longitude: 77.6 };
    const back = toPoint(BENGALURU, toOffset(BENGALURU, point, 20), 20);
    expect(metresBetween(point, back)).toBeLessThan(1);
  });

  it('moves 10 metres with an arrow key', () => {
    const north = moveByKey(BENGALURU, 'ArrowUp')!;
    expect(north.latitude).toBeGreaterThan(BENGALURU.latitude);
    expect(metresBetween(BENGALURU, north)).toBeCloseTo(10, 0);
    expect(moveByKey(BENGALURU, 'a')).toBeNull();
  });

  it('finds only addresses near the city', async () => {
    const found = await fakePlaces.suggest('112 outer ring', BENGALURU, 's');
    expect(found.map(({ id }) => id)).toEqual(['orr-bsk', 'orr-jpn']);
    expect(await fakePlaces.details('orr-jpn', 's')).toMatchObject({ pincode: '560078' });
    expect(await fakePlaces.suggest('Sayyaji Rao', BENGALURU, 's')).toEqual([]);
  });
});
