import { Badge } from '@kiranamart/ui-web';
import type { ComponentProps } from 'react';
import { statusLabel } from '../lib/status';
import type { ApplicationStatus, OwnApplication } from '../types';
import { PageHeading } from './page-heading';

const TONES: Record<ApplicationStatus, ComponentProps<typeof Badge>['variant']> = {
  draft: 'secondary',
  submitted: 'info',
  changes_requested: 'warning',
  approved: 'success',
  rejected: 'destructive'
};

/** Status, application number and shop, then what it means for the vendor. */
export function StatusHeading({
  application,
  title,
  children
}: {
  application: OwnApplication;
  title: string;
  children: React.ReactNode;
}) {
  const { status, number, business } = application;
  return (
    <div className='flex flex-col gap-3'>
      <div className='text-muted-foreground flex flex-wrap items-center gap-2 text-sm'>
        <Badge variant={TONES[status]}>{statusLabel(application)}</Badge>
        <span>{[number, business.shop_name].filter(Boolean).join(' · ')}</span>
      </div>
      <PageHeading title={title}>{children}</PageHeading>
    </div>
  );
}
