'use client';

import { useAppForm } from '@kiranamart/ui-web';
import { revalidateLogic } from '@tanstack/react-form';
import { useRef, useState } from 'react';
import { ApiError } from '@/lib/api/api-error';
import { failureText } from '@/lib/api/failure-text';
import { setServerError } from '@/lib/forms/server-errors';
import type { AgainRequestBody, ProductRequest } from '../../types';
import { requestFieldOf, type RequestErrorField } from '../lib/error-field';
import { toBody, type RequestRules, type RequestValues } from '../lib/values';
import { requestSchema } from '../schemas/request';

/** A size we have already: the vendor can add it from the catalog instead. */
export interface Duplicate {
  product_id: string;
  name: string;
}

export interface SendProblem {
  text: string;
  duplicate?: Duplicate;
  /** The request was sent again already, e.g. on another device. */
  next?: string;
}

interface Options {
  initial: RequestValues;
  rules: RequestRules;
  send: (body: AgainRequestBody) => Promise<ProductRequest>;
  onSent: (request: ProductRequest) => void;
  /** Some field has a message now. */
  onProblems: () => void;
}

/** State of the request form: checks, sending, and the answers of the server. */
export function useRequestForm({ initial, rules, send, onSent, onProblems }: Options) {
  const [problem, setProblem] = useState<SendProblem | null>(null);
  const [sending, setSending] = useState(false);
  const fromServer = useRef<RequestErrorField[]>([]);

  const form = useAppForm({
    defaultValues: initial,
    validationLogic: revalidateLogic({ mode: 'submit', modeAfterSubmission: 'change' }),
    validators: { onDynamic: requestSchema(rules) },
    onSubmitInvalid: onProblems,
    onSubmit: async ({ value }) => {
      setProblem(null);
      setSending(true);
      try {
        onSent(await send(toBody(value, rules)));
        // Stays locked: the page is on its way to the request.
      } catch (error) {
        setSending(false);
        showError(error);
      }
    }
  });

  const showAt = (field: RequestErrorField, message: string) => {
    fromServer.current.push(field);
    setServerError<RequestErrorField>(form, field, message);
  };

  function showError(error: unknown) {
    const {
      code,
      fieldErrors,
      problem: body,
      message
    } = error instanceof ApiError ? error : new ApiError(0);
    if (code === 'VENDOR_GROUP_NOT_ALLOWED' || code === 'DRUG_LICENCE_NOT_VALID') {
      showAt('category_id', message);
    }
    for (const [name, [text]] of Object.entries(fieldErrors)) {
      const field = requestFieldOf(name);
      if (field) showAt(field, text);
    }
    const [duplicate] = (body.duplicates ?? []) as Duplicate[];
    if (duplicate) setProblem({ text: 'One size is already in the catalog.', duplicate });
    else if (fromServer.current.length === 0) {
      const next = (body.next as { number: string } | undefined)?.number;
      setProblem({ text: failureText('send it', error), next });
    }
    if (fromServer.current.length > 0) onProblems();
  }

  return {
    form,
    problem,
    sending,
    submit() {
      // A message of the server would block the next try until its field is edited.
      for (const field of fromServer.current) {
        setServerError<RequestErrorField>(form, field, undefined);
      }
      fromServer.current = [];
      void form.handleSubmit();
    }
  };
}

export type RequestFormApi = ReturnType<typeof useRequestForm>['form'];
