'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { deactivateSchema, type DeactivateInput } from '../schemas/deactivate';
import { staffKeys } from './keys';

/** POST /access/staff/{id}/deactivate: signs them out on every device; reason goes to the audit log. */
export function useDeactivateVendorStaff(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: DeactivateInput) =>
      (
        await unwrap(
          browserApi().POST('/access/staff/{vendorUser}/deactivate', {
            params: { path: { vendorUser: id } },
            body: deactivateSchema.parse(input)
          })
        )
      ).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: staffKeys.all })
  });
}
