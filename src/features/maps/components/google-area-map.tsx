'use client';

import { Fragment, useEffect } from 'react';
import { useGoogleMap } from '../hooks/use-google-map';
import { areaBounds } from '../lib/area-bounds';
import type { GoogleMapSettings } from '../lib/provider';
import type { AreaMapProps } from '../types';
import { GoogleArea } from './google-area';
import { GoogleMarker } from './google-marker';
import { MapLoading } from './map-loading';

const PADDING = 16;

/** Google Maps with all delivery areas (MAP_PROVIDER=google). Read only. */
export function GoogleAreaMap({
  config,
  label,
  areas,
  onFail
}: AreaMapProps & { config: GoogleMapSettings }) {
  const [boxRef, ready] = useGoogleMap(config, { onFail });

  // The four sides as text: the map moves only when the areas really change.
  const bounds = JSON.stringify(areaBounds(areas));
  useEffect(() => {
    ready?.map.fitBounds(JSON.parse(bounds), PADDING);
  }, [ready, bounds]);

  return (
    <div
      role='group'
      aria-label={label}
      className='bg-muted relative h-64 w-full overflow-hidden rounded-lg border md:h-80'
    >
      <div ref={boxRef} className='size-full' />
      {ready ? (
        areas.map(({ id, label: name, point, radiusKm, active }) => (
          <Fragment key={id}>
            <GoogleArea
              ready={ready}
              point={point}
              radiusKm={radiusKm}
              look={active ? 'now' : 'off'}
            />
            <GoogleMarker {...ready} point={point} title={name} chip />
          </Fragment>
        ))
      ) : (
        <MapLoading />
      )}
    </div>
  );
}
