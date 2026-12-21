import type { VendorStaffRole, VendorStaffStatus } from '../types';

export interface StaffListParams {
  page: number;
  perPage: number;
  search: string;
  role: VendorStaffRole | null;
  status: VendorStaffStatus | null;
}

/** TanStack Query keys for the staff screens; invalidate `all` after any change. */
export const staffKeys = {
  all: ['vendor-staff'] as const,
  list: (params: StaffListParams) => ['vendor-staff', 'list', params] as const,
  detail: (id: string) => ['vendor-staff', 'detail', id] as const
};
