'use client';

import { Button, toast, useAppForm } from '@kiranamart/ui-web';
import { revalidateLogic, useStore } from '@tanstack/react-form';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { ConflictAlert } from '@/components/conflict-alert';
import { DiscardDialog } from '@/components/discard-dialog';
import { FieldRow } from '@/components/form/field-row';
import { MobileField } from '@/components/form/mobile-field';
import { FormAlert } from '@/features/auth/components/form-alert';
import { ApiError } from '@/lib/api/api-error';
import { failureText } from '@/lib/api/failure-text';
import { focusFirstProblem } from '@/lib/focus-first-problem';
import { setServerError } from '@/lib/forms/server-errors';
import { useLeaveGuard } from '@/lib/forms/use-leave-guard';
import { useUpdateOwnProfile } from '../api/use-update-own-profile';
import { PROFILE_PATH } from '../lib/paths';
import { shopSchema, toShopValues, type ShopValues } from '../schemas/shop';
import type { OwnProfile } from '../types';

const FIELDS = ['shop_name', 'contact_phone', 'contact_email'] as const;

/** Shop name, phone and email: the only things a vendor changes on its own (VND-W4.1). */
export function ShopForm({
  profile,
  onReload,
  reloading
}: {
  profile: OwnProfile;
  onReload: () => void;
  reloading: boolean;
}) {
  const router = useRouter();
  const update = useUpdateOwnProfile(profile.version);
  const formRef = useRef<HTMLFormElement>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);

  const form = useAppForm({
    defaultValues: toShopValues(profile),
    validationLogic: revalidateLogic({ mode: 'submit', modeAfterSubmission: 'change' }),
    validators: { onDynamic: shopSchema },
    onSubmitInvalid: () => focusFirstProblem(formRef.current),
    onSubmit: async ({ value }) => {
      setProblem(null);
      try {
        await update.mutateAsync(value);
      } catch (error) {
        showError(error);
        return;
      }
      toast.success('Shop details saved');
      router.push(PROFILE_PATH);
    }
  });
  const dirty = useStore(form.store, (state) => !state.isDefaultValue);
  const submitting = useStore(form.store, (state) => state.isSubmitting);
  const guard = useLeaveGuard(dirty && !submitting, PROFILE_PATH);

  function showError(error: unknown) {
    if (error instanceof ApiError && error.code === 'VENDOR_VERSION_CONFLICT') {
      setConflict(true);
      return;
    }
    const errors = error instanceof ApiError ? error.fieldErrors : {};
    const known = FIELDS.filter((name) => errors[name]);
    for (const name of known) setServerError<keyof ShopValues>(form, name, errors[name][0]);
    if (known.length > 0) focusFirstProblem(formRef.current);
    else setProblem(failureText('save', error));
  }

  return (
    <form
      ref={formRef}
      noValidate
      className='flex max-w-2xl flex-col gap-5'
      onSubmit={(event) => {
        event.preventDefault();
        // A message of the server would block the next try until its field is edited.
        for (const name of FIELDS) setServerError<keyof ShopValues>(form, name, undefined);
        void form.handleSubmit();
      }}
    >
      {conflict && (
        <ConflictAlert onReload={onReload} reloading={reloading}>
          These details were changed by someone else a moment ago.
        </ConflictAlert>
      )}
      {problem && <FormAlert>{problem}</FormAlert>}
      <fieldset disabled={submitting || conflict} className='flex flex-col gap-5'>
        <form.AppField
          name='shop_name'
          children={(field) => (
            <field.TextField
              label='Shop name'
              placeholder='e.g. Jayanagar Fresh'
              description='Customers see this. A new name shows straight away.'
              maxLength={60}
              autoFocus
            />
          )}
        />
        <FieldRow>
          <form.AppField
            name='contact_phone'
            children={() => (
              <MobileField
                label='Phone'
                placeholder='10 digit number'
                description='For our staff and riders, never shown to customers'
              />
            )}
          />
          <form.AppField
            name='contact_email'
            children={(field) => (
              <field.TextField
                label='Email'
                type='email'
                placeholder='name@example.com'
                description='For our staff. Your login does not change.'
                maxLength={191}
              />
            )}
          />
        </FieldRow>
      </fieldset>
      <div className='flex flex-col gap-2 border-t pt-4 sm:flex-row'>
        <Button type='submit' size='lg' loading={submitting} disabled={!dirty || conflict}>
          {submitting ? 'Saving…' : 'Save changes'}
        </Button>
        <Button
          type='button'
          variant='outline'
          size='lg'
          disabled={submitting}
          onClick={() => (conflict ? router.push(PROFILE_PATH) : guard.ask())}
        >
          Cancel
        </Button>
      </div>
      <DiscardDialog
        open={guard.asking}
        onOpenChange={(open) => !open && guard.stay()}
        onDiscard={guard.leave}
        description='The new shop details are not saved.'
      />
    </form>
  );
}
