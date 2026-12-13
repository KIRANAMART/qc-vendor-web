import type { Metadata } from 'next';
import { PageHeader } from '@/components/page-header';
import { ModuleCards } from '@/features/overview/components/module-cards';

export const metadata: Metadata = { title: 'Overview' };

// Placeholder overview (KAN-62). Today's orders and low-stock alerts come with those modules.
export default function OverviewPage() {
  return (
    <>
      <PageHeader title='Overview' description='Manage your store on KiranaMart.' />
      <ModuleCards />
    </>
  );
}
