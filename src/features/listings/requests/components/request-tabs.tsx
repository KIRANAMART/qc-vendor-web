import { ListTabs } from '../../shared/components/list-tabs';
import type { UrlState } from '../../shared/hooks/use-url-state';
import type { RequestStatus } from '../../types';
import { REQUEST_STATUS_LABELS } from '../lib/labels';

export type RequestTab = RequestStatus | 'all';

const TABS: RequestTab[] = ['all', 'waiting', 'approved', 'rejected', 'withdrawn'];

export const requestTabOf = (status: string): RequestTab =>
  TABS.find((tab) => tab === status) ?? 'all';

export function RequestTabs({
  url,
  current,
  counts
}: {
  url: UrlState;
  current: RequestTab;
  counts?: Record<RequestTab, number>;
}) {
  return (
    <ListTabs
      label='Request status'
      current={current}
      tabs={TABS.map((tab) => ({
        value: tab,
        label: tab === 'all' ? 'All' : REQUEST_STATUS_LABELS[tab],
        href: url.hrefWith({ status: tab === 'all' ? null : tab }),
        count: counts?.[tab]
      }))}
    />
  );
}
