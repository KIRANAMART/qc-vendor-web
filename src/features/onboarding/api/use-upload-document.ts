'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { OwnApplication } from '../types';
import { onboardingKeys } from './keys';
import { sendFile } from './send-file';

/** Sends one KYC file. It counts as soon as this succeeds; an older file of the same kind is replaced. */
export function useUploadDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: sendFile,
    onSuccess: (saved) => {
      queryClient.setQueryData<OwnApplication>(
        onboardingKeys.application,
        (old) =>
          old && { ...old, files: [...old.files.filter((f) => f.type !== saved.type), saved] }
      );
    },
    // Also after a cancel or an error: the server may have saved it, or the application changed.
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: onboardingKeys.application });
    }
  });
}
