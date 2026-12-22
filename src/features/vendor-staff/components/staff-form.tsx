'use client';

import { Button, toast, useAppForm } from '@kiranamart/ui-web';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { MobileField } from '@/components/form/mobile-field';
import { FormAlert } from '@/features/auth/components/form-alert';
import { ApiError } from '@/lib/api/api-error';
import { formatMobile } from '../lib/format';
import { STAFF_PATH } from '../lib/paths';
import { vendorStaffSchema, type VendorStaffFormValues } from '../schemas/vendor-staff';
import type { VendorStaff } from '../types';
import { DiscardDialog } from '@/components/discard-dialog';
import { RolePickerField } from './role-picker';

type FieldName = keyof VendorStaffFormValues;
type Banner = { tone: 'error' | 'warning'; text: string };

const FIELDS: readonly FieldName[] = ['name', 'phone', 'email', 'role'];
const DUPLICATE_MOBILE =
  'This mobile number is already used by another staff login. Use a different number.';

/**
 * IAM-W6.3 one form for add and edit staff. Add: invited + SMS set-password link (48 h), then
 * back to the list. Edit: "Save changes" only after a change. The store is fixed: the backend
 * takes it from the owner's login, the form never sends a vendor id.
 */
export function StaffForm({
  staff,
  save
}: {
  /** Edit: the staff member; add: undefined. */
  staff?: VendorStaff;
  save: (values: VendorStaffFormValues) => Promise<VendorStaff>;
}) {
  const router = useRouter();
  const editing = staff !== undefined;
  const [banner, setBanner] = useState<Banner | null>(null);
  const [limitReached, setLimitReached] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);

  const form = useAppForm({
    defaultValues: {
      name: staff?.name ?? '',
      phone: staff ? staff.phone.replace(/^\+91/, '') : '',
      email: staff?.email ?? '',
      role: staff?.role ?? ''
    } as VendorStaffFormValues,
    validators: { onSubmit: vendorStaffSchema },
    onSubmit: async ({ value }) => {
      setBanner(null);
      let saved: VendorStaff;
      try {
        saved = await save(value);
      } catch (error) {
        return showError(error);
      }
      if (editing) {
        toast.success('Changes saved');
      } else {
        toast.success(`Invite sent to +91 ${formatMobile(saved.phone)}`);
      }
      router.push(STAFF_PATH);
    }
  });

  function showError(error: unknown) {
    if (!(error instanceof ApiError)) {
      return setBanner({ tone: 'error', text: 'Something went wrong. Please try again.' });
    }
    if (error.code === 'VALIDATION_FAILED') {
      let duplicate = false;
      for (const [field, messages] of Object.entries(error.fieldErrors)) {
        if (!FIELDS.includes(field as FieldName)) continue;
        const isDuplicate = field === 'phone' && /already|taken/i.test(messages[0] ?? '');
        duplicate ||= isDuplicate;
        form.setFieldMeta(field as FieldName, (meta) => ({
          ...meta,
          isTouched: true,
          errorMap: {
            ...meta.errorMap,
            onSubmit: {
              message: isDuplicate
                ? 'Already used by another staff login'
                : (messages[0] ?? 'Check this field')
            }
          }
        }));
      }
      if (duplicate) setBanner({ tone: 'error', text: DUPLICATE_MOBILE });
      return;
    }
    if (error.code === 'VENDOR_STAFF_LIMIT_REACHED') {
      setLimitReached(true);
      return setBanner({
        tone: 'warning',
        text: 'You already have 20 active staff. Deactivate someone on the Staff list before adding more.'
      });
    }
    if (error.code === 'VENDOR_OWNER_PROTECTED') {
      return setBanner({
        tone: 'error',
        text: 'The owner can only be changed by KiranaMart support.'
      });
    }
    // 403 (role changed meanwhile), 404, 5xx: toast with the request id, the form stays filled.
    toast.error(`${error.message}${error.requestId ? ` Request id ${error.requestId}.` : ''}`);
  }

  const leave = () => router.push(STAFF_PATH);

  return (
    <form
      noValidate
      className='flex max-w-2xl flex-col gap-5'
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      {banner && <FormAlert tone={banner.tone}>{banner.text}</FormAlert>}
      <form.Subscribe selector={(s) => s.isSubmitting}>
        {(submitting) => (
          <fieldset disabled={submitting} className='flex flex-col gap-5'>
            <form.AppField
              name='name'
              children={(f) => (
                <f.TextField
                  label='Full name'
                  autoComplete='off'
                  placeholder='e.g. Vikas Yadav'
                  autoFocus
                />
              )}
            />
            <form.AppField
              name='phone'
              children={() => (
                <MobileField
                  description={
                    !editing
                      ? 'Login id, the invite SMS goes here'
                      : staff.status === 'invited'
                        ? 'Login id. Changing it sends the invite to the new number.'
                        : 'Login id. After a change they sign in with the new number.'
                  }
                />
              )}
            />
            <form.AppField
              name='email'
              children={(f) => (
                <f.TextField
                  label='Email (optional)'
                  type='email'
                  autoComplete='off'
                  placeholder='name@example.com'
                  description='Used for the invite and password reset when given.'
                />
              )}
            />
            <form.AppField name='role' children={() => <RolePickerField />} />
          </fieldset>
        )}
      </form.Subscribe>

      <p className='text-muted-foreground rounded-lg border border-dashed p-3 text-sm'>
        {editing
          ? `Status: ${staff.status === 'inactive' ? 'Inactive' : staff.status === 'invited' ? 'Invited' : 'Active'} (change it from the Staff list). Staff only ever see your store.`
          : 'We send an SMS (and email if given) with a set-password link, valid 48 hours. Staff only ever see your store.'}
      </p>

      <form.Subscribe selector={(s) => [s.isSubmitting, s.isDirty] as const}>
        {([submitting, dirty]) => (
          <div className='flex flex-col-reverse gap-2 sm:flex-row'>
            <Button
              type='button'
              variant='outline'
              onClick={() => (dirty ? setConfirmLeave(true) : leave())}
            >
              Cancel
            </Button>
            <Button
              type='submit'
              loading={submitting}
              disabled={limitReached || (editing && !dirty)}
            >
              {editing
                ? submitting
                  ? 'Saving…'
                  : 'Save changes'
                : submitting
                  ? 'Adding…'
                  : 'Add and send invite'}
            </Button>
          </div>
        )}
      </form.Subscribe>
      <DiscardDialog open={confirmLeave} onOpenChange={setConfirmLeave} onDiscard={leave} />
    </form>
  );
}
