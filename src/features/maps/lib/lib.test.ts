import { describe, expect, it } from 'vitest';
import { moveByKey } from './arrow-keys';
import { metresBetween, parsePoint } from './coordinates';
import { fakeSearch } from './fake-search';
import { toOffset, toPoint } from './projection';
import { mapProvider } from './provider';

const BENGALURU = { latitude: 12.9716, longitude: 77.5946 };

describe('map helpers', () => {
  it('refuses the drawn map in production', () => {
    expect(mapProvider({ MAP_PROVIDER: 'fake', APP_ENV: 'dev' })).toBe('fake');
    expect(mapProvider({ MAP_PROVIDER: 'fake', APP_ENV: 'production' })).toBe('none');
    expect(mapProvider({})).toBe('none');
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
    expect((await fakeSearch('112 outer ring', BENGALURU)).map((p) => p.pincode)).toEqual([
      '560070',
      '560078'
    ]);
    expect(await fakeSearch('Sayyaji Rao', BENGALURU)).toEqual([]);
  });
});
