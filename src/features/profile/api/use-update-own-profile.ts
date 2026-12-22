'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { toShopPayload, type ShopValues } from '../schemas/shop';
import { profileKeys } from './keys';

/** PATCH /partners/profile: shop name, phone and email. `version` is the one the form loaded. */
export function useUpdateOwnProfile(version: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (values: ShopValues) =>
      (
        await unwrap(
          browserApi().PATCH('/partners/profile', { body: { ...toShopPayload(values), version } })
        )
      ).data,
    onSuccess: (profile) => queryClient.setQueryData(profileKeys.own, profile)
  });
}
