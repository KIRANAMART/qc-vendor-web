'use client';

import { useAppForm } from '@kiranamart/ui-web';
import { revalidateLogic } from '@tanstack/react-form';
import { useRef, useState } from 'react';
import { ApiError } from '@/lib/api/api-error';
import { failureText } from '@/lib/api/failure-text';
import { setServerError } from '@/lib/forms/server-errors';
import { fieldOf, type ErrorField } from '../lib/error-field';
import { saveWarning, type SaveWarning } from '../lib/save-warning';
import { toLocationPayload, type LocationPayload, type LocationValues } from '../lib/values';
import { locationSchema, type LocationRules } from '../schemas/location';
import type { OwnLocation } from '../types';

interface Options {
  initial: LocationValues;
  /** Edit: what is saved now. */
  saved?: OwnLocation;
  rules: LocationRules;
  save: (payload: LocationPayload) => Promise<OwnLocation>;
  onSaved: (location: OwnLocation) => void;
  /** Some field has a message now. */
  onProblems: () => void;
}

/** State of the add and edit form: checks, the question before saving, and the server's answers. */
export function useLocationForm({ initial, saved, rules, save, onSaved, onProblems }: Options) {
  const [problem, setProblem] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [saving, setSaving] = useState(false);
  const [question, setQuestion] = useState<{
    warning: SaveWarning;
    payload: LocationPayload;
  } | null>(null);
  const fromServer = useRef<ErrorField[]>([]);

  const form = useAppForm({
    defaultValues: initial,
    validationLogic: revalidateLogic({ mode: 'submit', modeAfterSubmission: 'change' }),
    validators: { onDynamic: locationSchema(rules) },
    onSubmitInvalid: onProblems,
    onSubmit: async ({ value }) => {
      const payload = toLocationPayload(value, rules.ownDelivery);
      const warning = saveWarning(saved, payload);
      if (warning) setQuestion({ warning, payload });
      else await send(payload);
    }
  });

  async function send(payload: LocationPayload) {
    setProblem(null);
    setQuestion(null);
    setSaving(true);
    try {
      onSaved(await save(payload));
      // Stays locked: the page is on its way to the list.
    } catch (error) {
      setSaving(false);
      showError(error);
    }
  }

  function showError(error: unknown) {
    if (error instanceof ApiError && error.code === 'LOCATION_VERSION_CONFLICT') {
      setConflict(true);
      return;
    }
    const errors = Object.entries(error instanceof ApiError ? error.fieldErrors : {});
    for (const [name, [message]] of errors) {
      const field = fieldOf(name);
      if (!field) continue;
      fromServer.current.push(field);
      setServerError<ErrorField>(form, field, message);
    }
    if (fromServer.current.length > 0) onProblems();
    else setProblem(failureText('save', error));
  }

  return {
    form,
    problem,
    conflict,
    saving,
    warning: question?.warning ?? null,
    submit() {
      // A message of the server would block the next try until its field is edited.
      for (const field of fromServer.current) setServerError<ErrorField>(form, field, undefined);
      fromServer.current = [];
      void form.handleSubmit();
    },
    confirm: () => question && void send(question.payload),
    cancel: () => setQuestion(null)
  };
}

export type LocationFormApi = ReturnType<typeof useLocationForm>['form'];
