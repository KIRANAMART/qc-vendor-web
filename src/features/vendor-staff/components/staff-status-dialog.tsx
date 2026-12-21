'use client';

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  toast,
  useAppForm
} from '@kiranamart/ui-web';
import { useState } from 'react';
import { FormAlert } from '@/features/auth/components/form-alert';
import { ApiError } from '@/lib/api/api-error';
import { useDeactivateVendorStaff } from '../api/use-deactivate-vendor-staff';
import { useReactivateVendorStaff } from '../api/use-reactivate-vendor-staff';
import { deactivateSchema } from '../schemas/deactivate';
import type { VendorStaff } from '../types';

const problemText = (error: unknown) =>
  error instanceof ApiError
    ? `${error.message}${error.requestId ? ` Request id ${error.requestId}.` : ''}`
    : 'Something went wrong. Please try again.';

/** IAM-W6.2 row action: deactivate (reason required, signs out) or reactivate, by status. */
export function StaffStatusDialog({
  staff,
  open,
  onOpenChange
}: {
  staff: VendorStaff;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {staff.status === 'inactive' ? (
          <ReactivateBody staff={staff} close={() => onOpenChange(false)} />
        ) : (
          <DeactivateBody staff={staff} close={() => onOpenChange(false)} />
        )}
      </DialogContent>
    </Dialog>
  );
}

function DeactivateBody({ staff, close }: { staff: VendorStaff; close: () => void }) {
  const deactivate = useDeactivateVendorStaff(staff.id);
  const [problem, setProblem] = useState<string | null>(null);
  const form = useAppForm({
    defaultValues: { reason: '' },
    validators: { onSubmit: deactivateSchema },
    onSubmit: async ({ value }) => {
      setProblem(null);
      try {
        await deactivate.mutateAsync(value);
      } catch (error) {
        return setProblem(problemText(error));
      }
      toast.success(`${staff.name} deactivated`);
      close();
    }
  });

  return (
    <form
      noValidate
      className='flex flex-col gap-4'
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <DialogHeader>
        <DialogTitle>Deactivate {staff.name}?</DialogTitle>
        <DialogDescription>
          They are signed out on every device now and can&apos;t sign in until you reactivate them.
          Their order history stays.
        </DialogDescription>
      </DialogHeader>
      {problem && <FormAlert>{problem}</FormAlert>}
      <form.AppField
        name='reason'
        children={(field) => (
          <field.TextareaField
            label='Reason'
            required
            maxLength={255}
            placeholder='e.g. Left the job'
          />
        )}
      />
      <DialogFooter>
        <Button type='button' variant='outline' onClick={close}>
          Cancel
        </Button>
        <form.Subscribe selector={(s) => s.isSubmitting}>
          {(submitting) => (
            <Button type='submit' variant='destructive' loading={submitting}>
              {submitting ? 'Deactivating…' : 'Deactivate'}
            </Button>
          )}
        </form.Subscribe>
      </DialogFooter>
    </form>
  );
}

function ReactivateBody({ staff, close }: { staff: VendorStaff; close: () => void }) {
  const reactivate = useReactivateVendorStaff(staff.id);
  const [problem, setProblem] = useState<string | null>(null);

  const onConfirm = async () => {
    setProblem(null);
    try {
      await reactivate.mutateAsync();
    } catch (error) {
      return setProblem(problemText(error));
    }
    toast.success(`${staff.name} reactivated`);
    close();
  };

  return (
    <div className='flex flex-col gap-4'>
      <DialogHeader>
        <DialogTitle>Reactivate {staff.name}?</DialogTitle>
        <DialogDescription>
          They can sign in again with the same role. If they never set a password, a new invite SMS
          is sent.
        </DialogDescription>
      </DialogHeader>
      {problem && <FormAlert>{problem}</FormAlert>}
      <DialogFooter>
        <Button type='button' variant='outline' onClick={close}>
          Cancel
        </Button>
        <Button type='button' loading={reactivate.isPending} onClick={() => void onConfirm()}>
          {reactivate.isPending ? 'Reactivating…' : 'Reactivate'}
        </Button>
      </DialogFooter>
    </div>
  );
}
