'use client';

import { useMutation } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { LocationPayload } from '../lib/values';
import type { OwnLocation } from '../types';
import { useRefreshLocations } from './use-refresh-locations';

/** PATCH /partners/locations/{id}: the whole form, with the version it was loaded with. */
export function useUpdateLocation({ id, version }: Pick<OwnLocation, 'id' | 'version'>) {
  const refresh = useRefreshLocations();
  return useMutation({
    mutationFn: async (body: LocationPayload) =>
      (
        await unwrap(
          browserApi().PATCH('/partners/locations/{vendorLocation}', {
            params: { path: { vendorLocation: id } },
            body: { ...body, version }
          })
        )
      ).data,
    onSuccess: refresh
  });
}
