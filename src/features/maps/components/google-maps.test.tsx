import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { areaBounds } from '../lib/area-bounds';
import type { GoogleCircleOptions, LatLngLiteral } from '../lib/google-maps-types';
import type { ShopMapProps } from '../types';

type ClickListener = (event: { latLng: { toJSON(): LatLngLiteral } | null }) => void;

/** Stand-in for Google's library: records what our maps ask for. */
class FakeMap {
  static last: FakeMap;
  click: ClickListener = () => undefined;
  setCenter = vi.fn();
  setZoom = vi.fn();
  fitBounds = vi.fn();
  getCenter = () => ({ toJSON: () => ({ lat: 12.95, lng: 77.55 }) });
  constructor(readonly element: HTMLElement) {
    FakeMap.last = this;
  }
  addListener(_event: 'click', listener: ClickListener) {
    this.click = listener;
  }
}
class FakeMarker extends HTMLElement {
  position: LatLngLiteral | null = null;
  gmpDraggable = false;
  constructor(options?: { map: FakeMap; position: LatLngLiteral; title: string }) {
    super();
    if (!options) return;
    const { map, ...rest } = options;
    Object.assign(this, rest);
    map.element.append(this);
  }
  set map(map: FakeMap | null) {
    if (!map) this.remove();
  }
}
customElements.define('gmp-advanced-marker', FakeMarker);

const shapes = new Set<{ kind: 'circle' | 'dashes'; options: Record<string, unknown> }>();
const shape = (kind: 'circle' | 'dashes') =>
  class {
    private readonly own;
    constructor(options: Record<string, unknown>) {
      this.own = { kind, options };
      shapes.add(this.own);
    }
    setMap() {
      shapes.delete(this.own);
    }
  };
const circles = () =>
  [...shapes]
    .filter(({ kind }) => kind === 'circle')
    .map(({ options }) => options as unknown as GoogleCircleOptions);
const dashes = () => [...shapes].filter(({ kind }) => kind === 'dashes');

const importLibrary = async (name: string) =>
  name === 'maps'
    ? { Map: FakeMap, Circle: shape('circle'), Polyline: shape('dashes') }
    : { AdvancedMarkerElement: FakeMarker };
const script = () => document.querySelector<HTMLScriptElement>('script[src*="maps.googleapis"]');
const markers = () => [...document.querySelectorAll<FakeMarker>('gmp-advanced-marker')];
const load = () =>
  act(async () => {
    Object.assign(window, { google: { maps: { importLibrary } } });
    window.qcGoogleMapsReady?.();
  });
const tap = (lat: number, lng: number) =>
  act(() => FakeMap.last.click({ latLng: { toJSON: () => ({ lat, lng }) } }));

const config = { browserKey: 'browser-key', mapId: 'my-map' };
const city = { latitude: 12.9716, longitude: 77.5946 };
const door = { latitude: 12.9255, longitude: 77.5468 };
const props = (over: Partial<ShopMapProps> = {}): ShopMapProps => ({
  label: 'Map',
  pin: door,
  centre: city,
  radiusKm: 3,
  onMove: vi.fn(),
  onFail: vi.fn(),
  ...over
});

let GoogleShopMap: typeof import('./google-shop-map').GoogleShopMap;
let GoogleAreaMap: typeof import('./google-area-map').GoogleAreaMap;
beforeEach(async () => {
  shapes.clear();
  vi.resetModules(); // the loader keeps its state for the whole page
  ({ GoogleShopMap } = await import('./google-shop-map'));
  ({ GoogleAreaMap } = await import('./google-area-map'));
  document.documentElement.style.setProperty('--primary', '#0F7B5F');
  document.documentElement.style.setProperty('--muted-foreground', '#4E5A66');
});
afterEach(() => {
  script()?.remove();
  delete window.google;
  vi.useRealTimers();
});

describe('GoogleShopMap', () => {
  const show = (p: ShopMapProps) => <GoogleShopMap {...p} config={config} />;

  it('shows the city first; a tap or the button places the pin', async () => {
    const p = props({ pin: null, radiusKm: null });
    render(show(p));
    expect(new URL(script()!.src).searchParams.get('key')).toBe('browser-key');
    expect(screen.getByRole('status')).toHaveTextContent('Loading map…');
    await load();
    expect(FakeMap.last.setCenter).toHaveBeenLastCalledWith({ lat: 12.9716, lng: 77.5946 });
    expect(markers()).toHaveLength(0);
    tap(12.92551234, 77.5468);
    expect(p.onMove).toHaveBeenLastCalledWith({ latitude: 12.925512, longitude: 77.5468 });
    fireEvent.click(screen.getByRole('button', { name: 'Put the pin in the middle' }));
    expect(p.onMove).toHaveBeenLastCalledWith({ latitude: 12.95, longitude: 77.55 });
  });

  it('draws the area around the pin, and the saved one as a dotted line', async () => {
    const p = props();
    const { rerender } = render(show(p));
    await load();
    expect(circles()).toMatchObject([
      { center: { lat: 12.9255, lng: 77.5468 }, radius: 3000, fillColor: '#0F7B5F' }
    ]);
    // A tap inside the circle must reach the map.
    expect(circles()[0]!.clickable).toBe(false);
    expect(dashes()).toHaveLength(0);
    expect(FakeMap.last.fitBounds.mock.lastCall![0]).toEqual(
      areaBounds([{ point: door, radiusKm: 3 }])
    );

    rerender(show({ ...p, radiusKm: 2, saved: { point: door, radiusKm: 3 } }));
    expect(circles().map(({ radius }) => radius)).toEqual([2000]);
    expect(dashes()).toHaveLength(1);
    // Both must stay in view: nothing to move, the larger one was shown already.
    rerender(show({ ...p, radiusKm: 5, saved: { point: door, radiusKm: 3 } }));
    expect(FakeMap.last.fitBounds.mock.lastCall![0]).toEqual(
      areaBounds([{ point: door, radiusKm: 5 }])
    );
  });

  it('drag and arrow keys move the pin; the map stays, but follows a pin set elsewhere', async () => {
    const p = props();
    const { rerender } = render(show(p));
    await load();
    const { fitBounds } = FakeMap.last;
    fitBounds.mockClear();
    const [pin] = markers();
    pin!.position = { lat: 12.98, lng: 77.61 };
    fireEvent(pin!, new Event('gmp-dragend'));
    const dropped = { latitude: 12.98, longitude: 77.61 };
    expect(p.onMove).toHaveBeenLastCalledWith(dropped);
    rerender(show({ ...p, pin: dropped }));
    expect(fitBounds).not.toHaveBeenCalled();
    expect(circles()[0]!.center).toEqual({ lat: 12.98, lng: 77.61 });

    fireEvent.keyDown(pin!, { key: 'ArrowUp' });
    expect(p.onMove).toHaveBeenLastCalledWith({ latitude: 12.98009, longitude: 77.61 });
    pin!.setAttribute('aria-grabbed', 'true'); // Google's own keyboard dragging
    fireEvent.keyDown(pin!, { key: 'ArrowUp' });
    expect(p.onMove).toHaveBeenCalledTimes(2);

    rerender(show({ ...p, pin: door }));
    expect(fitBounds).toHaveBeenCalledOnce();
  });

  it('only shows without onMove', async () => {
    render(show(props({ onMove: undefined, radiusKm: null })));
    await load();
    expect(markers()[0]!.gmpDraggable).toBe(false);
    expect(FakeMap.last.setZoom).toHaveBeenLastCalledWith(17);
    expect(circles()).toHaveLength(0);
    tap(12, 77);
    expect(markers()[0]!.position).toEqual({ lat: 12.9255, lng: 77.5468 });
  });

  it('a script that does not load fails, and the next try asks again', async () => {
    const p = props();
    const { unmount } = render(show(p));
    const first = script()!;
    await act(async () => void first.dispatchEvent(new Event('error')));
    expect(p.onFail).toHaveBeenCalledOnce();
    unmount();
    render(show(props()));
    expect(script()).not.toBe(first);
    await load();
    expect(screen.queryByText('Loading map…')).not.toBeInTheDocument();
  });

  it('gives up after 15 seconds without an answer', async () => {
    vi.useFakeTimers();
    const p = props();
    render(show(p));
    await act(() => vi.advanceTimersByTimeAsync(15_000));
    expect(p.onFail).toHaveBeenCalledOnce();
  });

  it('a key refused after the map is drawn also fails, and is not asked again', async () => {
    const p = props();
    const { unmount } = render(show(p));
    await load();
    act(() => window.gm_authFailure?.());
    expect(p.onFail).toHaveBeenCalledOnce();
    unmount();
    const again = props();
    render(show(again));
    await waitFor(() => expect(again.onFail).toHaveBeenCalledOnce());
  });
});

describe('GoogleAreaMap', () => {
  const areas = [
    { id: 'l1', label: 'Jayanagar', point: door, radiusKm: 3, active: true },
    { id: 'l2', label: 'JP Nagar', point: city, radiusKm: 2.5, active: false }
  ];
  const show = (shown: typeof areas) => (
    <GoogleAreaMap label='Delivery areas' areas={shown} onFail={vi.fn()} config={config} />
  );

  it('shows every area, a closed one grey with a dashed line, and drops one that is gone', async () => {
    const { rerender } = render(show(areas));
    await load();
    expect(circles().map((c) => [c.radius, c.fillColor, c.strokeOpacity])).toEqual([
      [3000, '#0F7B5F', 1],
      [2500, '#4E5A66', 0]
    ]);
    expect(dashes()).toHaveLength(1);
    expect(markers().map((marker) => marker.textContent)).toEqual(['Jayanagar', 'JP Nagar']);
    const { fitBounds } = FakeMap.last;
    expect(fitBounds.mock.lastCall![0]).toEqual(areaBounds(areas));

    rerender(show([...areas])); // the same areas in a new list: the map must not jump back
    expect(fitBounds).toHaveBeenCalledOnce();
    rerender(show(areas.slice(0, 1)));
    expect(shapes.size).toBe(1);
    expect(markers()).toHaveLength(1);
    expect(fitBounds).toHaveBeenCalledTimes(2);
  });
});
