'use client';

import { useCreateVendorStaff } from '../api/use-create-vendor-staff';
import { StaffForm } from './staff-form';

/** /staff/new: the shared form in add mode. */
export function StaffCreate() {
  const create = useCreateVendorStaff();
  return <StaffForm save={(values) => create.mutateAsync(values)} />;
}
