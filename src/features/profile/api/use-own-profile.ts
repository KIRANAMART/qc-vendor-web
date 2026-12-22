'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { profileKeys } from './keys';

/** GET /partners/profile: the signed-in vendor. Owner and bank account are null for a manager. */
export function useOwnProfile() {
  return useQuery({
    queryKey: profileKeys.own,
    queryFn: async () => (await unwrap(browserApi().GET('/partners/profile'))).data
  });
}
