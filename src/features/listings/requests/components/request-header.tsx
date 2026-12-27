import type { ReactNode } from 'react';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { PageHeader } from '@/components/page-header';
import { PRODUCTS_PATH, REQUESTS_PATH, requestPath } from '../../shared/lib/paths';

/** Title and trail of the pages under My requests. */
export function RequestHeader({
  title,
  crumb,
  number,
  actions
}: {
  title: string;
  crumb: string;
  /** Between "My requests" and the page itself. */
  number?: string;
  actions?: ReactNode;
}) {
  return (
    <PageHeader
      title={title}
      breadcrumbs={
        <Breadcrumbs
          items={[
            { label: 'Products', href: PRODUCTS_PATH },
            { label: 'My requests', href: REQUESTS_PATH },
            ...(number ? [{ label: number, href: requestPath(number) }] : []),
            { label: crumb }
          ]}
        />
      }
      actions={actions}
    />
  );
}
