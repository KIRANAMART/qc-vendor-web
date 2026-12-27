'use client';

import { useLocationList } from '@/features/locations/api/use-location-list';
import type { OwnLocation } from '@/features/locations/types';
import { useOwnProfile } from '@/features/profile/api/use-own-profile';
import { useCategories } from '../../shared/api/use-categories';
import { useRequestOptions } from '../api/use-request-options';
import type { RequestRules } from '../lib/values';

export interface FormData {
  rules: RequestRules;
  locations: OwnLocation[];
}

/** What the form needs before it can open. */
export function useFormData() {
  const profile = useOwnProfile();
  const locations = useLocationList();
  const categories = useCategories();
  const options = useRequestOptions();
  const failed = [profile, locations, categories, options].find(
    ({ data, error }) => !data && error
  );
  const data: FormData | null =
    profile.data && locations.data && categories.data && options.data
      ? {
          rules: {
            categories: categories.data,
            options: options.data,
            dark: profile.data.delivery_mode === 'dark_store_stock'
          },
          locations: locations.data.data
        }
      : null;
  return { data, failed };
}
