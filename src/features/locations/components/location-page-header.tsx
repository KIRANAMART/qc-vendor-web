import type { ReactNode } from 'react';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { PageHeader } from '@/components/page-header';
import { LOCATIONS_PATH } from '../lib/paths';

/** "Locations / JP Nagar" above the title. */
export function LocationPageHeader({
  title,
  crumb = title,
  actions
}: {
  title: string;
  crumb?: string;
  actions?: ReactNode;
}) {
  return (
    <PageHeader
      title={title}
      breadcrumbs={
        <Breadcrumbs items={[{ label: 'Locations', href: LOCATIONS_PATH }, { label: crumb }]} />
      }
      actions={actions}
    />
  );
}
