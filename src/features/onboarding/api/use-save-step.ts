'use client';

import type { components } from '@kiranamart/api-vendor';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { DetailName, DetailValues } from '../config/details';
import { toDetailsBody } from '../lib/details';
import type { SaveStep } from '../types';
import { onboardingKeys } from './keys';

type Schemas = components['schemas'];

export interface SaveStepInput {
  step: SaveStep;
  /** Only these details are sent; the others stay as they are. */
  names: DetailName[];
  values: DetailValues;
  /** true = "Save and continue" (the whole step is checked), false = keep what is typed. */
  complete: boolean;
}

/** PATCH /partners/application/{step}. */
export function useSaveStep() {
  const queryClient = useQueryClient();
  return useMutation({
    // A reload that is still running must not put the old answer over the new one.
    onMutate: () => queryClient.cancelQueries({ queryKey: onboardingKeys.application }),
    mutationFn: async ({ step, names, values, complete }: SaveStepInput) => {
      const body = { ...toDetailsBody(names, values), complete };
      const api = browserApi();
      const save = {
        business: () =>
          api.PATCH('/partners/application/business', {
            body: body as Schemas['SaveBusinessRequest']
          }),
        owner: () =>
          api.PATCH('/partners/application/owner', { body: body as Schemas['SaveOwnerRequest'] }),
        documents: () =>
          api.PATCH('/partners/application/documents', {
            body: body as Schemas['SaveDocumentsRequest']
          }),
        bank: () =>
          api.PATCH('/partners/application/bank', { body: body as Schemas['SaveBankRequest'] })
      }[step];
      return (await unwrap(save())).data;
    },
    onSuccess: (application) => queryClient.setQueryData(onboardingKeys.application, application)
  });
}
