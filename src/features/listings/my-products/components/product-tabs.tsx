import { ListTabs } from '../../shared/components/list-tabs';
import type { UrlState } from '../../shared/hooks/use-url-state';
import type { ListingStatus } from '../../types';
import { STATUS_LABELS } from '../lib/status';

export type ProductTab = ListingStatus | 'all' | 'waiting';
export type TabCounts = Record<ProductTab, number>;

const TABS: { value: ProductTab; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'live', label: STATUS_LABELS.live },
  { value: 'paused', label: STATUS_LABELS.paused },
  { value: 'to_finish', label: STATUS_LABELS.to_finish },
  { value: 'stopped', label: STATUS_LABELS.stopped },
  { value: 'waiting', label: 'Waiting for approval' }
];

export const tabOf = (status: string): ProductTab =>
  TABS.find(({ value }) => value === status)?.value ?? 'all';

export function ProductTabs({
  url,
  current,
  counts
}: {
  url: UrlState;
  current: ProductTab;
  counts?: TabCounts;
}) {
  return (
    <ListTabs
      label='Product status'
      current={current}
      tabs={TABS.map(({ value, label }) => ({
        value,
        label,
        href: url.hrefWith({ status: value === 'all' ? null : value }),
        count: counts?.[value]
      }))}
    />
  );
}
