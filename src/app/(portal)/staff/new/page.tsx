import type { Metadata } from 'next';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { PageHeader } from '@/components/page-header';
import { StaffCreate } from '@/features/vendor-staff/components/staff-create';
import { STAFF_PATH } from '@/features/vendor-staff/lib/paths';
import { STAFF_PERMISSION } from '@/lib/auth/permissions';
import { requirePermission } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Add staff' };

// IAM-W6.3 add staff (owner only).
export default async function NewStaffPage() {
  await requirePermission(STAFF_PERMISSION, `${STAFF_PATH}/new`);
  return (
    <>
      <PageHeader
        title='Add staff'
        breadcrumbs={
          <Breadcrumbs
            items={[{ label: 'Settings' }, { label: 'Staff', href: STAFF_PATH }, { label: 'New' }]}
          />
        }
      />
      <StaffCreate />
    </>
  );
}
