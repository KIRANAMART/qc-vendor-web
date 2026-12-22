'use client';

import { useState } from 'react';
import { TitledCard } from '@/components/titled-card';
import { useMapAdapter } from '@/features/maps/components/map-adapter-provider';
import type { OwnLocation } from '../types';

/** Pin and delivery area to look at. */
export function AreaCard({ location }: { location: OwnLocation }) {
  const adapter = useMapAdapter();
  const [failed, setFailed] = useState(false);
  const { latitude, longitude, status } = location;
  const radiusKm = status ? location.radius_km : null;
  return (
    <TitledCard title={status ? 'Delivery area' : 'Map pin'}>
      <div className='flex flex-col gap-3'>
        {status && (
          <p>
            {radiusKm === null
              ? 'Not set'
              : `Up to ${radiusKm} km around the shop, in ${location.delivery_minutes} minutes`}
          </p>
        )}
        {adapter && !failed ? (
          <adapter.ShopMap
            label={`Map with your shop${radiusKm ? ` and ${radiusKm} km delivery area` : ''}`}
            pin={{ latitude, longitude }}
            centre={{ latitude, longitude }}
            radiusKm={radiusKm}
            onFail={() => setFailed(true)}
          />
        ) : (
          <p className='text-muted-foreground'>
            Map position {latitude}, {longitude}
          </p>
        )}
      </div>
    </TitledCard>
  );
}
