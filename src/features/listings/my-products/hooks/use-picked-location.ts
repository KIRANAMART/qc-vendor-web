'use client';

import type { OwnLocation } from '@/features/locations/types';
import type { UrlState } from '../../shared/hooks/use-url-state';

const KEY = 'qc-vendor-location';

/** The location in the address, else the last one picked on this device, else the first open one. */
export function usePickedLocation(
  locations: OwnLocation[],
  url: UrlState,
  /** Filters that make no sense at another location. */
  reset: Record<string, null> = {}
) {
  const find = (id: string | null) => locations.find((location) => location.id === id);
  const picked =
    find(url.get('location')) ??
    // Read only after the locations were loaded, so never while the server renders.
    (locations.length > 1 ? find(read()) : undefined) ??
    locations.find(({ status }) => status === 'open') ??
    locations[0];
  return {
    picked: picked as OwnLocation | undefined,
    pick: (id: string) => {
      try {
        localStorage.setItem(KEY, id);
      } catch {
        // Storage is off: it is just not remembered.
      }
      url.replace({ ...reset, location: id });
    }
  };
}

function read(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}
