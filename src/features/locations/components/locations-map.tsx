'use client';

import { Button } from '@kiranamart/ui-web';
import Link from 'next/link';
import { useState } from 'react';
import { useMapAdapter } from '@/features/maps/components/map-adapter-provider';
import { FormAlert } from '@/features/auth/components/form-alert';
import { locationEditPath } from '../lib/paths';
import type { OwnLocation } from '../types';
import { MapLegend } from './map-legend';

/** All delivery areas together (VND-W4.2). */
export function LocationsMap({
  locations,
  canManage
}: {
  locations: OwnLocation[];
  canManage: boolean;
}) {
  const adapter = useMapAdapter();
  const [failed, setFailed] = useState(false);
  const areas = locations.flatMap((location) =>
    location.radius_km === null
      ? []
      : [
          {
            id: location.id,
            label: location.name,
            point: { latitude: location.latitude, longitude: location.longitude },
            radiusKm: location.radius_km,
            active: location.status === 'open'
          }
        ]
  );
  const missing = locations.filter(({ radius_km }) => radius_km === null);

  return (
    <div className='flex flex-col gap-3 text-sm'>
      {!adapter && <FormAlert tone='info'>The map is not available yet. Use the list.</FormAlert>}
      {adapter && failed && (
        <FormAlert tone='warning' className='flex flex-wrap items-center gap-3'>
          The map didn&apos;t load.
          <Button variant='outline' size='sm' onClick={() => setFailed(false)}>
            Try again
          </Button>
        </FormAlert>
      )}
      {adapter && !failed && areas.length > 0 && (
        <>
          <adapter.AreaMap
            label={`Map of your delivery areas: ${areas.map(({ label, radiusKm }) => `${label} ${radiusKm} km`).join(', ')}`}
            areas={areas}
            onFail={() => setFailed(true)}
          />
          <MapLegend />
        </>
      )}
      {missing.map(({ id, name }) => (
        <p key={id} className='text-muted-foreground'>
          {name} is not on the map: its delivery area is not set.{' '}
          {canManage && (
            <Link
              href={locationEditPath(id)}
              className='text-primary font-semibold underline underline-offset-4'
            >
              Finish setup
            </Link>
          )}
        </p>
      ))}
    </div>
  );
}
