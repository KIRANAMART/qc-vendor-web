import { describe, expect, it, vi } from 'vitest';
import { googlePlacesProvider } from './index';

const KEY = 'server-secret';
const near = { latitude: 12.9716, longitude: 77.5946 };
const answering = (body: unknown, status = 200) =>
  vi.fn<typeof fetch>(async () => Response.json(body, { status }));
const part = (longText: string, ...types: string[]) => ({ longText, shortText: '', types });
const prediction = (placeId: string, main: string, second: string | null, ...types: string[]) => ({
  placePrediction: {
    placeId,
    types,
    structuredFormat: {
      mainText: { text: main },
      ...(second && { secondaryText: { text: second } })
    }
  }
});

describe('suggest', () => {
  it('asks only around the city, in one session, and leaves out whole states', async () => {
    const fetchFn = answering({
      suggestions: [
        prediction('p1', '112, Outer Ring Road', 'Banashankari, Bengaluru', 'street_address'),
        prediction('p2', 'Karnataka', null, 'administrative_area_level_1'),
        prediction('p3', 'Jayanagar', null, 'sublocality')
      ]
    });
    expect(await googlePlacesProvider(KEY, fetchFn).suggest('112 outer', near, 's1')).toEqual([
      { id: 'p1', title: '112, Outer Ring Road', subtitle: 'Banashankari, Bengaluru' },
      { id: 'p3', title: 'Jayanagar', subtitle: '' }
    ]);
    const init = fetchFn.mock.calls[0]![1]!;
    expect(new Headers(init.headers).get('x-goog-api-key')).toBe(KEY);
    expect(JSON.parse(String(init.body))).toMatchObject({
      input: '112 outer',
      sessionToken: 's1',
      locationRestriction: { circle: { center: near, radius: 50_000 } }
    });
  });

  it('no suggestions is an empty answer at Google', async () => {
    expect(await googlePlacesProvider(KEY, answering({})).suggest('xyzq', near, 's')).toEqual([]);
  });
});

describe('details', () => {
  const details = (addressComponents: unknown[], fetchFn = answering({ location: near })) => {
    if (addressComponents.length > 0) {
      fetchFn = answering({ location: near, addressComponents });
    }
    return { fetchFn, answer: googlePlacesProvider(KEY, fetchFn).details('p1', 's1') };
  };

  it('reads pin, street, area and pincode with the cheapest fields', async () => {
    const { fetchFn, answer } = details([
      part('112', 'street_number'),
      part('Outer Ring Road', 'route'),
      part('2nd Stage', 'sublocality', 'sublocality_level_2'),
      part('Banashankari', 'sublocality', 'sublocality_level_1'),
      part('Bengaluru', 'locality'),
      part('560 070', 'postal_code')
    ]);
    expect(await answer).toEqual({
      point: near,
      street: '112, Outer Ring Road',
      area: 'Banashankari',
      pincode: '560070'
    });
    const [url, init] = fetchFn.mock.calls[0]!;
    expect(new URL(String(url)).searchParams.get('sessionToken')).toBe('s1');
    expect(new Headers(init!.headers).get('x-goog-fieldmask')).toBe('location,addressComponents');
  });

  it('what Google does not know stays empty', async () => {
    const nothing = { point: near, street: null, area: null, pincode: null };
    expect(await details([]).answer).toEqual(nothing);
    expect(await details([part('Unnamed Road', 'route')]).answer).toEqual(nothing);
  });
});

describe('when Google fails', () => {
  it('the error has the reason, but never the key or the text', async () => {
    const refused = answering({ error: { status: 'PERMISSION_DENIED', message: 'IP' } }, 403);
    await expect(googlePlacesProvider(KEY, refused).suggest('abc', near, 's')).rejects.toThrow(
      'place search: 403 PERMISSION_DENIED IP'
    );
    await expect(
      googlePlacesProvider(KEY, answering({ location: 'x' })).details('p1', 's')
    ).rejects.toThrow('unexpected answer');
    const failing = vi.fn<typeof fetch>(async () => {
      throw new TypeError(`fetch failed ${KEY}`);
    });
    const error = await googlePlacesProvider(KEY, failing)
      .suggest('abc', near, 's')
      .catch((e: unknown) => e);
    expect(String(error)).toBe('PlacesError: place search: no answer (TypeError)');
  });
});
