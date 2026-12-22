'use client';

import { cn } from '@kiranamart/ui-web';
import { useState, type KeyboardEvent, type PointerEvent } from 'react';
import { moveByKey } from '../lib/arrow-keys';
import { toOffset, toPoint } from '../lib/projection';
import type { MapPoint, ShopMapProps } from '../types';
import { FakeStreets } from './fake-streets';
import { MapPin } from './map-pin';
import { ZoomButtons } from './zoom-buttons';

/** The circle gets this radius in pixels, so that it fits on a phone. */
const CIRCLE_PIXELS = 105;
const CLOSE_UP = 5;
const SCALE = { min: 1, max: 150 };

const samePoint = (a: MapPoint, b: MapPoint | null) =>
  a.latitude === b?.latitude && a.longitude === b.longitude;

/**
 * Drawn stand-in for a real map (MAP_PROVIDER=fake): distances and the circle are right, the streets
 * are not. Tap or drag to place the pin; arrow keys move it by 10 metres.
 */
export function FakeShopMap({
  label,
  pin,
  centre,
  radiusKm,
  saved,
  onMove,
  invalid,
  describedBy
}: ShopMapProps) {
  const home = pin ?? centre;
  const [origin, setOrigin] = useState(home);
  const [seen, setSeen] = useState(home);
  const [placedHere, setPlacedHere] = useState<MapPoint | null>(null);
  const [zoom, setZoom] = useState(1);

  // A pin that came from somewhere else (search, typed): show that place. Under the finger it stays put.
  if (!samePoint(home, seen)) {
    setSeen(home);
    if (!samePoint(home, placedHere)) setOrigin(home);
  }

  const widest = Math.max(radiusKm ?? 0, saved?.radiusKm ?? 0);
  const fitted = widest > 0 ? (widest * 1000) / CIRCLE_PIXELS : CLOSE_UP;
  const metresPerPixel = Math.min(SCALE.max, Math.max(SCALE.min, fitted / zoom));
  const circle = (km: number) => (km * 1000) / metresPerPixel;
  const at = pin && toOffset(origin, pin, metresPerPixel);
  const savedAt = saved && toOffset(origin, saved.point, metresPerPixel);

  const place = (point: MapPoint) => {
    setPlacedHere(point);
    onMove?.(point);
  };
  const placeAt = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - box.left - box.width / 2;
    const y = event.clientY - box.top - box.height / 2;
    place(toPoint(origin, { x, y }, metresPerPixel));
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const next = moveByKey(home, event.key);
    if (!next) return;
    event.preventDefault();
    place(next);
    setOrigin(next);
  };

  const drawing = (
    <>
      <FakeStreets />
      <svg
        aria-hidden='true'
        width='1'
        height='1'
        className='pointer-events-none absolute top-1/2 left-1/2 overflow-visible'
      >
        {saved && savedAt && (
          <circle
            data-circle='saved'
            cx={savedAt.x}
            cy={savedAt.y}
            r={circle(saved.radiusKm)}
            strokeWidth='2'
            strokeDasharray='4 4'
            className='stroke-primary fill-none'
          />
        )}
        {at && radiusKm !== null && (
          <circle
            data-circle='area'
            data-km={radiusKm}
            cx={at.x}
            cy={at.y}
            r={circle(radiusKm)}
            strokeWidth='2.5'
            className='fill-primary/15 stroke-primary'
          />
        )}
        {at && <MapPin x={at.x} y={at.y} />}
      </svg>
    </>
  );

  return (
    <div
      className={cn(
        'bg-muted relative h-80 w-full overflow-hidden rounded-lg border md:h-93',
        'in-disabled:pointer-events-none in-disabled:opacity-60',
        invalid && 'border-destructive'
      )}
    >
      {onMove ? (
        <button
          type='button'
          aria-label={label}
          aria-describedby={describedBy}
          data-invalid={invalid || undefined}
          className='focus-visible:ring-ring/50 absolute inset-0 cursor-crosshair overflow-hidden rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-inset'
          onPointerDown={placeAt}
          onPointerMove={(event) => event.buttons === 1 && placeAt(event)}
          onKeyDown={onKeyDown}
        >
          {drawing}
        </button>
      ) : (
        <div role='img' aria-label={label} className='absolute inset-0'>
          {drawing}
        </div>
      )}
      <ZoomButtons
        onZoom={(direction) => {
          setZoom((now) => Math.min(64, Math.max(1 / 4, direction === 'in' ? now * 2 : now / 2)));
          setOrigin(home);
        }}
      />
      <span className='bg-background text-muted-foreground pointer-events-none absolute right-2 bottom-2 rounded px-1.5 py-0.5 text-xs'>
        Test map
      </span>
    </div>
  );
}
