'use client';

import { Button, cn } from '@kiranamart/ui-web';
import { useEffect, useRef, type KeyboardEvent } from 'react';
import { useGoogleMap } from '../hooks/use-google-map';
import { areaBounds } from '../lib/area-bounds';
import { moveByKey } from '../lib/arrow-keys';
import { toMapPoint } from '../lib/google-maps-types';
import type { GoogleMapSettings } from '../lib/provider';
import type { MapPoint, ShopMapProps } from '../types';
import { GoogleArea } from './google-area';
import { GoogleMarker } from './google-marker';
import { MapLoading } from './map-loading';

const ZOOM = { city: 12, pin: 17 };
const PADDING = 16;

/** Google Maps with the shop and its delivery area (MAP_PROVIDER=google). Tap or drag to place the pin. */
export function GoogleShopMap({
  config,
  label,
  pin,
  centre,
  radiusKm,
  saved,
  onMove,
  invalid,
  describedBy,
  onFail
}: ShopMapProps & { config: GoogleMapSettings }) {
  /** The last place the user put the pin on this map: no need to move the map there. */
  const placedHere = useRef<MapPoint | null>(null);
  const place = (point: MapPoint) => {
    placedHere.current = point;
    onMove?.(point);
  };
  const [boxRef, ready] = useGoogleMap(config, {
    onFail,
    onClick: onMove && place,
    mapTypes: true
  });

  const { latitude, longitude } = pin ?? centre;
  const hasPin = pin !== null;
  const widest = Math.max(radiusKm ?? 0, saved?.radiusKm ?? 0);
  const shownRadius = useRef<number | null>(null);
  // Show the whole area, else the shop from close by, else the city.
  useEffect(() => {
    if (!ready) return;
    const own = placedHere.current;
    const byHand = own?.latitude === latitude && own.longitude === longitude;
    if (byHand && shownRadius.current === widest) return;
    shownRadius.current = widest;
    if (hasPin && widest > 0) {
      const area = { point: { latitude, longitude }, radiusKm: widest };
      ready.map.fitBounds(areaBounds([area]), PADDING);
    } else if (!byHand) {
      ready.map.setCenter({ lat: latitude, lng: longitude });
      ready.map.setZoom(hasPin ? ZOOM.pin : ZOOM.city);
    }
  }, [ready, latitude, longitude, hasPin, widest]);

  const onKeyDown = (event: KeyboardEvent) => {
    const marker = (event.target as Element).closest('gmp-advanced-marker');
    // While Google's own keyboard dragging runs (Alt + Space), the arrow keys are Google's.
    if (!pin || !onMove || !marker || marker.getAttribute('aria-grabbed') === 'true') return;
    const next = moveByKey(pin, event.key);
    if (!next) return;
    event.preventDefault();
    event.stopPropagation();
    place(next);
  };
  const placeInMiddle = () => {
    const middle = ready?.map.getCenter();
    if (middle) place(toMapPoint(middle.toJSON()));
  };

  return (
    <div
      role='group'
      aria-label={label}
      aria-describedby={describedBy}
      onKeyDownCapture={onKeyDown}
      className={cn(
        'bg-muted relative h-80 w-full overflow-hidden rounded-lg border md:h-93',
        // The form locks its fields while it saves.
        'in-disabled:pointer-events-none in-disabled:opacity-60',
        invalid && 'border-destructive'
      )}
    >
      <div ref={boxRef} className='size-full' />
      {!ready && <MapLoading />}
      {ready && saved && <GoogleArea ready={ready} {...saved} look='saved' />}
      {ready && pin && radiusKm !== null && (
        <GoogleArea ready={ready} point={pin} radiusKm={radiusKm} look='now' />
      )}
      {ready && pin && (
        <GoogleMarker {...ready} point={pin} title='Your shop' onDrop={onMove && place} />
      )}
      {ready && !pin && onMove && (
        // For keyboards: Google's map moves with the arrow keys, but has no way to tap it.
        <Button
          type='button'
          variant='outline'
          className='absolute right-2 bottom-8 left-2 mx-auto w-fit'
          onClick={placeInMiddle}
        >
          Put the pin in the middle
        </Button>
      )}
    </div>
  );
}
