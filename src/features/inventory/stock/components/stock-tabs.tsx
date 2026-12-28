import { ListTabs } from '@/features/listings/shared/components/list-tabs';
import type { UrlState } from '@/features/listings/shared/hooks/use-url-state';
import { CLOSED_PANELS } from '../../shared/components/stock-panels';

const TABS = [
  { value: 'all', label: 'All' },
  { value: 'low', label: 'Low' },
  { value: 'out', label: 'Out of stock' },
  { value: 'not_counted', label: 'Not counted' }
] as const;

export type StockTab = (typeof TABS)[number]['value'];
export type StockCounts = Record<StockTab, number> & { low_stock: number };

export const tabOf = (url: UrlState): StockTab =>
  TABS.find(({ value }) => value === url.get('status'))?.value ?? 'all';

export function StockTabs({
  url,
  counts,
  dark = false
}: {
  url: UrlState;
  counts?: StockCounts;
  /** Goods in our dark stores: our team counts, so there is nothing to finish here. */
  dark?: boolean;
}) {
  return (
    <ListTabs
      label='Stock'
      current={tabOf(url)}
      tabs={TABS.filter(({ value }) => !dark || value !== 'not_counted').map(
        ({ value, label }) => ({
          value,
          label,
          href: url.hrefWith({ ...CLOSED_PANELS, status: value === 'all' ? null : value }),
          count: counts?.[value]
        })
      )}
    />
  );
}
