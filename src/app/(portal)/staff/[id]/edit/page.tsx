import type { Metadata } from 'next';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { PageHeader } from '@/components/page-header';
import { StaffEdit } from '@/features/vendor-staff/components/staff-edit';
import { STAFF_PATH, staffEditPath } from '@/features/vendor-staff/lib/paths';
import { STAFF_PERMISSION } from '@/lib/auth/permissions';
import { requirePermission } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Edit staff' };

// IAM-W6.3 edit staff (owner only). Another vendor's id shows "Staff member not found" (backend 404).
export default async function EditStaffPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requirePermission(STAFF_PERMISSION, staffEditPath(id));
  return (
    <>
      <PageHeader
        title='Edit staff'
        breadcrumbs={
          <Breadcrumbs
            items={[{ label: 'Settings' }, { label: 'Staff', href: STAFF_PATH }, { label: 'Edit' }]}
          />
        }
      />
      <StaffEdit id={id} />
    </>
  );
}
