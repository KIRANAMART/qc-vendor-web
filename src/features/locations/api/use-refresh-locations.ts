'use client';

import { useQueryClient } from '@tanstack/react-query';
import { profileKeys } from '@/features/profile/api/keys';
import { locationKeys } from './keys';

/** After any change: the list, the open location, and "Get ready to sell" on the profile. */
export function useRefreshLocations() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: locationKeys.all }),
      queryClient.invalidateQueries({ queryKey: profileKeys.own })
    ]);
}
