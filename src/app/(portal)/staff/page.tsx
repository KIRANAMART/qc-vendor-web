import { buttonVariants } from '@kiranamart/ui-web';
import { Plus } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { PageHeader } from '@/components/page-header';
import { StaffTable } from '@/features/vendor-staff/components/staff-table';
import { STAFF_PATH } from '@/features/vendor-staff/lib/paths';
import { STAFF_PERMISSION } from '@/lib/auth/permissions';
import { requirePermission } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Staff' };

// IAM-W6.2 staff list. Only the owner (staff.manage); others get the 403 page.
export default async function StaffPage() {
  await requirePermission(STAFF_PERMISSION, STAFF_PATH);
  return (
    <>
      <PageHeader
        title='Staff'
        breadcrumbs={<Breadcrumbs items={[{ label: 'Settings' }, { label: 'Staff' }]} />}
        actions={
          <Link
            href={`${STAFF_PATH}/new`}
            className={buttonVariants({ className: 'w-full sm:w-auto' })}
          >
            <Plus aria-hidden='true' />
            Add staff
          </Link>
        }
      />
      <Suspense>
        <StaffTable />
      </Suspense>
    </>
  );
}
