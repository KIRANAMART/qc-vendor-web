import type { Metadata } from 'next';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { PageHeader } from '@/components/page-header';
import { ShopEdit } from '@/features/profile/components/shop-edit';
import { PROFILE_EDIT_PATH, PROFILE_PATH } from '@/features/profile/lib/paths';
import { PROFILE_MANAGE } from '@/lib/auth/permissions';
import { requirePermission } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Edit shop details' };

// VND-W4.1 edit shop name, phone and email (owner only).
export default async function EditProfilePage() {
  await requirePermission(PROFILE_MANAGE, PROFILE_EDIT_PATH);
  return (
    <>
      <PageHeader
        title='Edit shop details'
        breadcrumbs={
          <Breadcrumbs
            items={[{ label: 'Business profile', href: PROFILE_PATH }, { label: 'Edit' }]}
          />
        }
      />
      <ShopEdit />
    </>
  );
}
