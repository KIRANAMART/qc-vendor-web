'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { toStaffPayload, type VendorStaffFormValues } from '../schemas/vendor-staff';
import { staffKeys } from './keys';

/** POST /access/staff: adds a manager/packer as "invited"; the backend sends the SMS invite (48 h). */
export function useCreateVendorStaff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (values: VendorStaffFormValues) =>
      (await unwrap(browserApi().POST('/access/staff', { body: toStaffPayload(values) }))).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: staffKeys.all })
  });
}
