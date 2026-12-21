'use client';

import { Skeleton, buttonVariants } from '@kiranamart/ui-web';
import Link from 'next/link';
import { FormAlert } from '@/features/auth/components/form-alert';
import { useUpdateVendorStaff } from '../api/use-update-vendor-staff';
import { useVendorStaff } from '../api/use-vendor-staff';
import { STAFF_PATH } from '../lib/paths';
import { LoadError } from './load-error';
import { StaffForm } from './staff-form';

/** /staff/[id]/edit: loads the staff member (skeleton), then the shared form in edit mode. */
export function StaffEdit({ id }: { id: string }) {
  const staff = useVendorStaff(id);
  const update = useUpdateVendorStaff(id);

  if (staff.isPending) {
    return (
      <div
        aria-busy='true'
        aria-label='Loading staff member'
        className='flex max-w-2xl flex-col gap-5'
      >
        {[0, 1, 2].map((i) => (
          <div key={i} className='flex flex-col gap-2'>
            <Skeleton className='h-4 w-24' />
            <Skeleton className='h-9 w-full' />
          </div>
        ))}
        <Skeleton className='h-20 w-full' />
      </div>
    );
  }
  if (staff.isError) {
    return (
      <LoadError
        what='this staff member'
        error={staff.error}
        onRetry={() => void staff.refetch()}
        backToList
      />
    );
  }
  if (staff.data.role === 'owner') {
    // The owner row has no Edit; this is for a typed link.
    return (
      <div className='flex max-w-2xl flex-col gap-3'>
        <FormAlert>The owner can only be changed by KiranaMart support.</FormAlert>
        <Link
          href={STAFF_PATH}
          className={buttonVariants({ variant: 'outline', className: 'self-start' })}
        >
          Back to list
        </Link>
      </div>
    );
  }
  return <StaffForm staff={staff.data} save={(values) => update.mutateAsync(values)} />;
}
