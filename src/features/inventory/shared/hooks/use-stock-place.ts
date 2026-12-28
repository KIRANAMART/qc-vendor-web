'use client';

import { usePickedLocation } from '@/features/listings/my-products/hooks/use-picked-location';
import { useUrlState } from '@/features/listings/shared/hooks/use-url-state';
import { useLocationList } from '@/features/locations/api/use-location-list';
import { useOwnProfile } from '@/features/profile/api/use-own-profile';

/** Where the stock of this vendor is: at the own locations, or in our dark stores. */
export function useStockPlace(reset: Record<string, null> = {}) {
  const url = useUrlState();
  const profile = useOwnProfile();
  const locationList = useLocationList();
  const locations = locationList.data?.data ?? [];
  const { picked, pick } = usePickedLocation(locations, url, reset);

  const ready = profile.data !== undefined && locationList.data !== undefined;
  const dark = profile.data?.delivery_mode === 'dark_store_stock';
  return {
    url,
    locations,
    picked,
    pick,
    ready,
    dark,
    noLocation: ready && !dark && !picked,
    failed: ready ? undefined : [profile, locationList].find(({ error, data }) => error && !data)
  };
}
