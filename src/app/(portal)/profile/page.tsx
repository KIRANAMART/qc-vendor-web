import { buttonVariants, cn } from '@kiranamart/ui-web';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/page-header';
import { BusinessProfile } from '@/features/profile/components/business-profile';
import { PROFILE_EDIT_PATH, PROFILE_PATH } from '@/features/profile/lib/paths';
import { can, PROFILE_MANAGE, PROFILE_VIEW } from '@/lib/auth/permissions';
import { requirePermission } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Business profile' };

// VND-W4.1 business profile: owner and manager; only the owner can edit.
export default async function ProfilePage() {
  const user = await requirePermission(PROFILE_VIEW, PROFILE_PATH);
  const canManage = can(user, PROFILE_MANAGE);
  return (
    <>
      <PageHeader
        title='Business profile'
        actions={
          canManage && (
            <Link
              href={PROFILE_EDIT_PATH}
              className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'w-full sm:w-auto')}
            >
              Edit shop details
            </Link>
          )
        }
      />
      <BusinessProfile canManage={canManage} />
    </>
  );
}
