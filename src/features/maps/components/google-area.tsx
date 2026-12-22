'use client';

import { useEffect } from 'react';
import type { ReadyGoogleMap } from '../hooks/use-google-map';
import { circlePath } from '../lib/circle-path';
import type { MapPoint } from '../types';

/** Google needs a colour value, so the token is read from the page. */
const tokenColour = (token: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(token).trim();

/** A delivery area. `now` filled, `saved` only a dotted line, `off` grey with a dashed line. */
export function GoogleArea({
  ready: { map, libraries },
  point,
  radiusKm,
  look
}: {
  ready: ReadyGoogleMap;
  point: MapPoint;
  radiusKm: number;
  look: 'now' | 'saved' | 'off';
}) {
  const { latitude, longitude } = point;
  useEffect(() => {
    const colour = tokenColour(look === 'off' ? '--muted-foreground' : '--primary');
    // clickable: false lets a tap inside the circle reach the map and move the pin.
    const shapes = [
      look !== 'saved' &&
        new libraries.Circle({
          map,
          center: { lat: latitude, lng: longitude },
          radius: radiusKm * 1000,
          strokeColor: colour,
          strokeOpacity: look === 'now' ? 1 : 0,
          strokeWeight: 2,
          fillColor: colour,
          fillOpacity: 0.15,
          clickable: false
        }),
      look !== 'now' &&
        new libraries.Polyline({
          map,
          path: circlePath({ latitude, longitude }, radiusKm).map((corner) => ({
            lat: corner.latitude,
            lng: corner.longitude
          })),
          clickable: false,
          strokeOpacity: 0,
          icons: [
            {
              icon: {
                path: look === 'saved' ? 'M 0,-1 0,1' : 'M 0,-4 0,4',
                // In pixels. Without a scale Google multiplies by the line width and the gaps close.
                scale: 1,
                strokeColor: colour,
                strokeOpacity: 1,
                strokeWeight: look === 'saved' ? 2 : 3
              },
              offset: '0',
              repeat: look === 'saved' ? '6px' : '14px'
            }
          ]
        })
    ];
    return () => {
      for (const shape of shapes) if (shape) shape.setMap(null);
    };
  }, [map, libraries, latitude, longitude, radiusKm, look]);
  return null;
}
