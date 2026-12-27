'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { catalogKeys } from './keys';

/** GET /catalog/categories: only what this vendor may sell, in the order of the tree. */
export function useCategories() {
  return useQuery({
    queryKey: catalogKeys.categories,
    queryFn: async () => (await unwrap(browserApi().GET('/catalog/categories'))).data
  });
}
