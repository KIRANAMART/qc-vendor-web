'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { toStaffPayload, type VendorStaffFormValues } from '../schemas/vendor-staff';
import { staffKeys } from './keys';

/** PATCH /access/staff/{id}: name, mobile, email, role. A role change applies within a minute. */
export function useUpdateVendorStaff(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (values: VendorStaffFormValues) =>
      (
        await unwrap(
          browserApi().PATCH('/access/staff/{vendorUser}', {
            params: { path: { vendorUser: id } },
            body: toStaffPayload(values)
          })
        )
      ).data,
    onSuccess: (staff) => {
      queryClient.setQueryData(staffKeys.detail(id), staff);
      return queryClient.invalidateQueries({ queryKey: staffKeys.all });
    }
  });
}
