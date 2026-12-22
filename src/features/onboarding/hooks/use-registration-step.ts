'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useMemo, useRef, useState } from 'react';
import { ApiError } from '@/lib/api/api-error';
import { onboardingKeys } from '../api/keys';
import { useSaveStep } from '../api/use-save-step';
import { detailsOf, itemsOfStep } from '../config/details';
import { documentOf, isDocumentType } from '../config/documents';
import { missingFiles } from '../lib/details';
import { failureText } from '@/lib/api/failure-text';
import { isOutdated } from '../lib/errors';
import { focusFirstProblem } from '@/lib/focus-first-problem';
import { resumePath } from '../lib/paths';
import type { DocumentType, OwnApplication, SaveStep } from '../types';
import { useDetailsForm } from './use-details-form';
import { useDocumentUploads } from './use-document-uploads';
import { useExit } from './use-exit';

/**
 * What every registration step does (VND-W3): check and save on "Save and continue", keep what is
 * typed when leaving, stay on the page with everything typed when a save fails.
 */
export function useRegistrationStep(application: OwnApplication, id: SaveStep) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const container = useRef<HTMLFormElement>(null);
  const save = useSaveStep();
  const uploads = useDocumentUploads();
  const { exit, exiting } = useExit();
  const [failure, setFailure] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const { required_files } = application;
  const items = useMemo(
    () =>
      itemsOfStep(id).filter((item) => {
        const type = documentOf(item);
        return type === null || required_files.includes(type);
      }),
    [id, required_files]
  );
  const names = useMemo(() => detailsOf(items), [items]);
  const form = useDetailsForm(application, names);
  const missing = missingFiles(application, items.filter(isDocumentType));

  /** Returns the saved application, or null when the page has something to show. */
  async function saveDetails(complete: boolean): Promise<OwnApplication | null> {
    setFailure(null);
    try {
      return await save.mutateAsync({ step: id, names, values: form.values, complete });
    } catch (error) {
      if (isOutdated(error)) {
        void queryClient.invalidateQueries({ queryKey: onboardingKeys.application });
      } else if (error instanceof ApiError && error.code === 'VALIDATION_FAILED') {
        const others = form.showErrors(error.fieldErrors);
        if (others.length > 0) setFailure(others[0]);
        focusFirstProblem(container.current);
        return null;
      }
      setFailure(failureText('save', error));
      return null;
    }
  }

  return {
    id,
    application,
    form,
    uploads,
    container,
    failure,
    busy: save.isPending || exiting || leaving,
    /** Files "Save and continue" asked for and that are still not there. */
    missing: checked ? missing.filter((type) => !uploads.states[type]) : [],
    fileOf: (type: DocumentType) => application.files.find((file) => file.type === type),

    async saveAndContinue() {
      setChecked(true);
      const valid = await form.check();
      if (!valid || missing.length > 0) return focusFirstProblem(container.current);
      const saved = await saveDetails(true);
      if (!saved) return;
      setLeaving(true);
      router.push(resumePath(saved));
    },

    /** Back, the stepper: keeps what is typed, even if incomplete. */
    async leaveTo(path: string) {
      if (form.dirty && !(await saveDetails(false))) return;
      setLeaving(true);
      router.push(path);
    },

    async saveAndExit() {
      if (form.dirty && !(await saveDetails(false))) return;
      await exit();
    }
  };
}

export type RegistrationStepState = ReturnType<typeof useRegistrationStep>;
