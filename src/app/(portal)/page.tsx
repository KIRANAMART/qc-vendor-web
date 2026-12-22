import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { PageHeader } from '@/components/page-header';
import { ModuleCards } from '@/features/overview/components/module-cards';
import { OverviewNotice } from '@/features/profile/components/overview-notice';
import { can, landingPath, PROFILE_VIEW } from '@/lib/auth/permissions';
import { requireVendorUser } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Overview' };

// Placeholder overview (KAN-62). Today's orders and low-stock alerts come with those modules.
// Packers have no overview: they land on Orders (IAM-W6.1).
export default async function OverviewPage() {
  const user = await requireVendorUser('/');
  if (landingPath(user) !== '/') redirect(landingPath(user));
  return (
    <>
      <PageHeader title='Overview' description='Manage your store on KiranaMart.' />
      {can(user, PROFILE_VIEW) && <OverviewNotice />}
      <ModuleCards permissions={user.permissions} />
    </>
  );
}
