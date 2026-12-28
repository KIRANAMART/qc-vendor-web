import { ListTabs } from '@/features/listings/shared/components/list-tabs';
import type { UrlState } from '@/features/listings/shared/hooks/use-url-state';
import { CLOSED_PANELS } from '../../shared/components/stock-panels';

const TABS = [
  { value: 'all', label: 'All' },
  { value: 'out', label: 'Out of stock' },
  { value: 'low', label: 'Low' }
] as const;

export type LowTab = (typeof TABS)[number]['value'];

export const lowTabOf = (url: UrlState): LowTab =>
  TABS.find(({ value }) => value === url.get('status'))?.value ?? 'all';

export function LowTabs({ url, counts }: { url: UrlState; counts?: Record<LowTab, number> }) {
  return (
    <ListTabs
      label='Low stock'
      current={lowTabOf(url)}
      tabs={TABS.map(({ value, label }) => ({
        value,
        label,
        href: url.hrefWith({ ...CLOSED_PANELS, status: value === 'all' ? null : value }),
        count: counts?.[value]
      }))}
    />
  );
}
