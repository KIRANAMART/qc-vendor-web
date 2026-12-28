'use client';

import { FilterSelect } from '@/features/listings/shared/components/filter-select';
import type { UrlState } from '@/features/listings/shared/hooks/use-url-state';
import { useStoresWithGoods } from '../api/use-stores-with-goods';

/** ?store=: only the goods in one of our dark stores. Not shown with only one. */
export function StoreFilter({ url }: { url: UrlState }) {
  const { data: stores = [] } = useStoresWithGoods();
  if (stores.length < 2) return null;
  return (
    <FilterSelect
      label='Store'
      className='md:w-64'
      value={url.get('store')}
      options={stores.map(({ id, name }) => ({ value: id, label: name }))}
      onChange={(store) => url.replace({ store })}
    />
  );
}
