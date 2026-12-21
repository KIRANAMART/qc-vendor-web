'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { staffKeys } from './keys';

/** POST /access/staff/{id}/reactivate: active again, or invited + a new SMS if no password was set. */
export function useReactivateVendorStaff(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () =>
      (
        await unwrap(
          browserApi().POST('/access/staff/{vendorUser}/reactivate', {
            params: { path: { vendorUser: id } }
          })
        )
      ).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: staffKeys.all })
  });
}
