'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { stockKeys } from './keys';

/** Our dark stores that hold goods of this vendor. The API has no list of them, so the rows tell. */
export const useStoresWithGoods = () =>
  useQuery({
    queryKey: stockKeys.stores,
    queryFn: async () => {
      const query = { per_page: 100 };
      const { data } = await unwrap(browserApi().GET('/inventory/stock', { params: { query } }));
      const stores = new Map(data.flatMap((item) => item.stores.map(({ id, name }) => [id, name])));
      return [...stores]
        .map(([id, name]) => ({ id, name }))
        .toSorted((a, b) => a.name.localeCompare(b.name));
    }
  });
