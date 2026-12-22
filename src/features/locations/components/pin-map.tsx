'use client';

import { FieldError } from '@kiranamart/ui-web';
import { AddressSearch } from '@/features/maps/components/address-search';
import type { FoundPlace, MapAdapter, MapPoint } from '@/features/maps/types';
import type { LocationFormApi } from '../hooks/use-location-form';
import type { OwnLocation } from '../types';

export function PinMap({
  form,
  adapter,
  pin,
  centre,
  near,
  radiusKm,
  saved,
  onMove,
  onPick,
  onFail
}: {
  form: LocationFormApi;
  adapter: MapAdapter;
  pin: MapPoint | null;
  centre: MapPoint;
  /** The city: the search stays around it. */
  near: MapPoint;
  radiusKm: number | null;
  saved?: OwnLocation;
  onMove: (point: MapPoint) => void;
  onPick: (place: FoundPlace) => void;
  onFail: () => void;
}) {
  const areaChanged =
    saved &&
    (saved.radius_km !== radiusKm ||
      saved.latitude !== pin?.latitude ||
      saved.longitude !== pin.longitude);
  return (
    <form.Field
      name='latitude'
      children={({ state }) => {
        const { errors, isTouched } = state.meta;
        const invalid = isTouched && errors.length > 0;
        return (
          <div className='flex flex-col gap-2'>
            <div className='relative'>
              {adapter.places && (
                <AddressSearch places={adapter.places} near={near} onPick={onPick} />
              )}
              <adapter.ShopMap
                label={
                  pin
                    ? `Map with your shop${radiusKm ? ` and ${radiusKm} km delivery area` : ''}. Arrow keys move the pin.`
                    : 'Map. Tap to place the pin on your shop.'
                }
                pin={pin}
                centre={centre}
                radiusKm={radiusKm}
                saved={
                  areaChanged && saved.radius_km !== null
                    ? { point: saved, radiusKm: saved.radius_km }
                    : null
                }
                invalid={invalid}
                describedBy={invalid ? 'pin-help pin-error' : 'pin-help'}
                onMove={onMove}
                onFail={onFail}
              />
            </div>
            <p id='pin-help' className='text-muted-foreground text-sm'>
              {pin
                ? 'Drag the pin until it is on your shop door.'
                : adapter.places
                  ? 'Search your address, or tap the map to place the pin.'
                  : 'Tap the map to place the pin.'}
              {areaChanged && saved.radius_km !== null && ' The dotted line is the saved area.'}
            </p>
            {invalid && (
              <FieldError
                id='pin-error'
                errors={errors as Array<{ message?: string } | undefined>}
              />
            )}
          </div>
        );
      }}
    />
  );
}
