'use client';

import { useStore } from '@tanstack/react-form';
import { useState } from 'react';
import { parsePoint } from '@/features/maps/lib/coordinates';
import { useMapAdapter } from '@/features/maps/components/map-adapter-provider';
import type { FoundPlace, MapPoint } from '@/features/maps/types';
import type { LocationFormApi } from '../hooks/use-location-form';
import { addressOf, pinValues, SUGGESTED_AREA } from '../lib/values';
import type { OwnLocation } from '../types';
import { PinMap } from './pin-map';
import { TypedPin } from './typed-pin';

/** Where the shop is: on the map, or typed when there is no map. */
export function PinSection({
  form,
  city,
  saved,
  ownDelivery
}: {
  form: LocationFormApi;
  city: MapPoint | null;
  saved?: OwnLocation;
  ownDelivery: boolean;
}) {
  const adapter = useMapAdapter();
  const [failed, setFailed] = useState(false);
  const values = useStore(form.store, (state) => state.values);
  const pin = parsePoint(values);
  const centre = pin ?? city;

  const suggestArea = () => {
    const { radius_km, delivery_minutes } = form.state.values;
    if (!ownDelivery || saved || pin || radius_km || delivery_minutes) return;
    form.setFieldValue('radius_km', SUGGESTED_AREA.radius_km);
    form.setFieldValue('delivery_minutes', SUGGESTED_AREA.delivery_minutes);
  };
  const movePin = (point: MapPoint) => {
    suggestArea();
    const { latitude, longitude } = pinValues(point);
    form.setFieldValue('latitude', latitude);
    form.setFieldValue('longitude', longitude);
  };
  const pickPlace = (place: FoundPlace) => {
    movePin(place.point);
    const { building_street, area, pincode } = addressOf(place, form.state.values);
    if (building_street) form.setFieldValue('building_street', building_street);
    if (area) form.setFieldValue('area', area);
    if (pincode) form.setFieldValue('pincode', pincode);
  };

  return (
    <section aria-labelledby='pin-title' className='flex flex-col gap-3'>
      <h2 id='pin-title' className='text-lg font-semibold'>
        Map pin
      </h2>
      {adapter && centre && !failed ? (
        <PinMap
          form={form}
          adapter={adapter}
          pin={pin}
          centre={centre}
          near={city ?? centre}
          radiusKm={ownDelivery ? circleOf(values.radius_km) : null}
          saved={saved}
          onMove={movePin}
          onPick={pickPlace}
          onFail={() => setFailed(true)}
        />
      ) : (
        <TypedPin
          form={form}
          onRetry={failed ? () => setFailed(false) : undefined}
          onChange={suggestArea}
        />
      )}
    </section>
  );
}

/** The circle to draw while a number is being typed. */
function circleOf(radius: string): number | null {
  const km = Number(radius);
  return km >= 0.5 && km <= 10 ? km : null;
}
