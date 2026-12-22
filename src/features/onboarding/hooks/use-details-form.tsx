'use client';

import { useAppForm } from '@kiranamart/ui-web';
import { revalidateLogic, useStore } from '@tanstack/react-form';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { DetailInput } from '../components/detail-input';
import type { DetailName, DetailValues } from '../config/details';
import { panFromGstin, toDetailValues } from '../lib/details';
import { detailsSchema } from '../schemas/details';
import type { OwnApplication } from '../types';

export interface DetailsForm {
  /** The input of one detail, with its label, help and error. */
  field: (name: DetailName) => ReactNode;
  values: DetailValues;
  /** Something was typed since the page opened. */
  dirty: boolean;
  /** Checks every detail on the page and shows the errors. */
  check: () => Promise<boolean>;
  /** Shows the server's messages next to the fields. Returns the ones without a field here. */
  showErrors: (errors: Record<string, string[]>) => string[];
}

/**
 * The form behind the registration steps and "Changes requested". Checked on the first submit, then
 * on every change (VND-W3). A reload of the application never overwrites what is typed.
 */
export function useDetailsForm(
  application: OwnApplication,
  names: readonly DetailName[]
): DetailsForm {
  const [defaultValues] = useState(() => toDetailValues(application));
  const accountSaved = application.bank.bank_account_number !== null;
  const schema = useMemo(() => detailsSchema(names, { accountSaved }), [names, accountSaved]);
  const checked = useRef(false);

  const form = useAppForm({
    defaultValues,
    validationLogic: revalidateLogic({ mode: 'submit', modeAfterSubmission: 'change' }),
    validators: { onDynamic: schema },
    onSubmit: () => {
      checked.current = true;
    }
  });
  const values = useStore(form.store, (state) => state.values);
  const dirty = useStore(form.store, (state) => state.isDirty);
  const filledPan = useRef(panFromGstin(defaultValues.gstin));

  function fillPan(gstin: string) {
    const pan = panFromGstin(gstin);
    if (!pan || !names.includes('pan')) return;
    // Only an empty box or our own suggestion: never something the vendor typed.
    const current = form.getFieldValue('pan');
    if (current === '' || current === filledPan.current) form.setFieldValue('pan', pan);
    filledPan.current = pan;
  }

  return {
    values,
    dirty,
    field: (name) => (
      <form.AppField
        key={name}
        name={name}
        listeners={
          name === 'gstin' ? { onChange: ({ value }) => fillPan(String(value)) } : undefined
        }
        children={() => <DetailInput name={name} context={{ application, values }} />}
      />
    ),
    async check() {
      // Messages from the server would block the next submit until every one of them is edited.
      for (const name of names) {
        form.setFieldMeta(name, (meta) => ({
          ...meta,
          errorMap: { ...meta.errorMap, onSubmit: undefined }
        }));
      }
      checked.current = false;
      await form.handleSubmit();
      return checked.current;
    },
    showErrors(errors) {
      const others: string[] = [];
      for (const [name, messages] of Object.entries(errors)) {
        if (!names.includes(name as DetailName)) {
          others.push(messages[0]);
          continue;
        }
        form.setFieldMeta(name as DetailName, (meta) => ({
          ...meta,
          isTouched: true,
          errorMap: { ...meta.errorMap, onSubmit: { message: messages[0] } }
        }));
      }
      return others;
    }
  };
}
