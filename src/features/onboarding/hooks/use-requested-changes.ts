'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useMemo, useRef, useState } from 'react';
import { ApiError } from '@/lib/api/api-error';
import { onboardingKeys } from '../api/keys';
import { useSaveStep } from '../api/use-save-step';
import { useSubmitApplication } from '../api/use-submit-application';
import { detailsOf, ITEMS } from '../config/details';
import { ITEM_TITLES } from '../config/labels';
import { STEPS } from '../config/steps';
import { isReady, openChanges } from '../lib/changes';
import { sameDetail, toDetailValues } from '../lib/details';
import { failureText } from '@/lib/api/failure-text';
import { isOutdated, missingOf, notFixedOf } from '../lib/errors';
import { focusFirstProblem } from '@/lib/focus-first-problem';
import type { ChangeItem, OwnApplication, SaveStep } from '../types';
import { useDetailsForm } from './use-details-form';
import { useDocumentUploads } from './use-document-uploads';
import { useExit } from './use-exit';

/** "Changes requested": one form over the asked items; files save at once, details on Send again. */
export function useRequestedChanges(application: OwnApplication) {
  const queryClient = useQueryClient();
  const container = useRef<HTMLFormElement>(null);
  const save = useSaveStep();
  const submit = useSubmitApplication();
  const uploads = useDocumentUploads();
  const { exit, exiting } = useExit();
  const [failure, setFailure] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [checked, setChecked] = useState(false);
  const [refused, setRefused] = useState<ChangeItem[]>([]);

  const changes = useMemo(() => openChanges(application), [application]);
  const names = useMemo(() => detailsOf(changes.map((change) => change.item)), [changes]);
  const form = useDetailsForm(application, names);
  // The details as staff saw them, to see what the vendor changed on this page.
  const [before] = useState(() => toDetailValues(application));
  const cards = changes.map((change) => ({
    ...change,
    ready: isReady(application, change, before, form.values) && !refused.includes(change.item)
  }));
  const left = cards.filter((card) => !card.ready).length;

  /** Saves the steps with a changed detail. False when the page has something to show. */
  async function saveDetails(complete: boolean): Promise<boolean> {
    const saved = toDetailValues(
      queryClient.getQueryData<OwnApplication>(onboardingKeys.application) ?? application
    );
    for (const { id } of STEPS) {
      if (id === 'review') continue;
      const step: SaveStep = id;
      const ofStep = detailsOf(
        changes.map((change) => change.item).filter((item) => ITEMS[item].step === step)
      );
      if (ofStep.every((name) => sameDetail(name, saved, form.values))) continue;
      try {
        await save.mutateAsync({ step, names: ofStep, values: form.values, complete });
      } catch (error) {
        showError(error, 'save');
        return false;
      }
    }
    return true;
  }

  function showError(error: unknown, what: string) {
    const missing = missingOf(error);
    const others = form.showErrors(
      error instanceof ApiError && error.code === 'VALIDATION_FAILED'
        ? error.fieldErrors
        : Object.fromEntries(missing.map(({ field, message }) => [field, [message]]))
    );
    const notFixed = notFixedOf(error);
    setRefused(notFixed);
    if (isOutdated(error)) {
      void queryClient.invalidateQueries({ queryKey: onboardingKeys.application });
    }
    if (missing.length > 0) {
      setFailure(missing.map((m) => `${ITEM_TITLES[m.item]}: ${m.message}`).join(' '));
    } else if (error instanceof ApiError && error.code === 'VALIDATION_FAILED') {
      setFailure(others[0] ?? null);
    } else if (notFixed.length === 0) {
      setFailure(failureText(what, error));
    }
    focusFirstProblem(container.current);
  }

  return {
    form,
    uploads,
    container,
    cards,
    left,
    failure,
    sending,
    /** "Send again" was pressed too early: show it on the cards that are still open. */
    showOpen: checked,
    busy: sending || exiting || save.isPending,

    /** A new file or a new detail: the server's "not fixed" is out of date. */
    changed: () => setRefused([]),

    async sendAgain() {
      setChecked(true);
      setFailure(null);
      setRefused([]);
      const valid = await form.check();
      if (!valid || cards.some((card) => !card.ready)) return focusFirstProblem(container.current);
      setSending(true);
      try {
        if (await saveDetails(true)) await submit.mutateAsync({});
      } catch (error) {
        showError(error, 'send');
      } finally {
        setSending(false);
      }
    },

    async saveAndExit() {
      setFailure(null);
      if (form.dirty && !(await saveDetails(false))) return;
      await exit();
    }
  };
}

export type RequestedChanges = ReturnType<typeof useRequestedChanges>;
