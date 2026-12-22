'use client';

import { Button, toast } from '@kiranamart/ui-web';
import { useStore } from '@tanstack/react-form';
import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { ConflictAlert } from '@/components/conflict-alert';
import { DiscardDialog } from '@/components/discard-dialog';
import { FormAlert } from '@/features/auth/components/form-alert';
import type { OwnProfile } from '@/features/profile/types';
import { focusFirstProblem } from '@/lib/focus-first-problem';
import { useLeaveGuard } from '@/lib/forms/use-leave-guard';
import { useLocationForm } from '../hooks/use-location-form';
import { LOCATIONS_PATH, locationReadyPath } from '../lib/paths';
import type { LocationPayload, LocationValues } from '../lib/values';
import type { OwnLocation } from '../types';
import { AddressSection } from './address-section';
import { ClosedDaysCard } from './closed-days-card';
import { DarkStoreNote } from './dark-store-note';
import { DeliverySection } from './delivery-section';
import { HoursCard } from './hours-card';
import { PinSection } from './pin-section';
import { SaveQuestion } from './save-question';

/** One form to add and to edit a location (VND-W4.2). The address and the pin are enough to save. */
export function LocationForm({
  profile,
  initial,
  saved,
  save,
  onReload,
  reloading = false
}: {
  profile: OwnProfile;
  initial: LocationValues;
  /** Edit: what is saved now. Add: undefined. */
  saved?: OwnLocation;
  save: (payload: LocationPayload) => Promise<OwnLocation>;
  onReload?: () => void;
  reloading?: boolean;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const { city } = profile.business;
  const ownDelivery = profile.delivery_mode !== 'dark_store_stock';

  const { form, problem, conflict, saving, warning, submit, confirm, cancel } = useLocationForm({
    initial,
    saved,
    rules: {
      ownDelivery,
      takesOrders: saved?.status === 'open',
      city,
      savedPin: saved ?? null
    },
    save,
    onProblems: () => focusFirstProblem(formRef.current),
    onSaved: (location) => {
      const nowReady = location.status === 'closed' && (!saved || saved.status === 'setup');
      toast.success(saved ? `${location.name} saved` : `${location.name} added`);
      router.push(nowReady ? locationReadyPath(location.id) : LOCATIONS_PATH);
    }
  });
  const dirty = useStore(form.store, (state) => !state.isDefaultValue);
  const guard = useLeaveGuard(dirty && !saving, LOCATIONS_PATH);

  // The Save button is far below the message.
  useEffect(() => {
    if (problem || conflict) alertRef.current?.scrollIntoView({ block: 'center' });
  }, [problem, conflict]);

  return (
    <form
      ref={formRef}
      noValidate
      className='flex flex-col gap-6'
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div ref={alertRef} className='flex flex-col gap-3 empty:hidden'>
        {conflict && onReload && (
          <ConflictAlert onReload={onReload} reloading={reloading}>
            This location was changed on another device a moment ago.
          </ConflictAlert>
        )}
        {problem && <FormAlert>{problem}</FormAlert>}
        {saved?.status === 'setup' && !conflict && (
          <FormAlert tone='warning'>
            <strong>Not ready yet.</strong> Set the delivery area and the opening hours, then you
            can take orders here.
          </FormAlert>
        )}
      </div>
      <fieldset disabled={saving || conflict} className='flex min-w-0 flex-col gap-6'>
        <div className='grid items-start gap-6 lg:grid-cols-2'>
          <AddressSection form={form} city={city?.name ?? ''} />
          <div className='flex min-w-0 flex-col gap-6'>
            <PinSection form={form} city={city} saved={saved} ownDelivery={ownDelivery} />
            {ownDelivery ? <DeliverySection form={form} /> : <DarkStoreNote />}
          </div>
        </div>
        {ownDelivery && (
          <div className='grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]'>
            <HoursCard form={form} disabled={saving || conflict} />
            <form.AppField name='closures' children={() => <ClosedDaysCard />} />
          </div>
        )}
      </fieldset>
      <div className='flex flex-col gap-2 border-t pt-4 sm:flex-row sm:items-center'>
        <Button
          type='submit'
          size='lg'
          loading={saving}
          disabled={conflict || (saved !== undefined && !dirty)}
        >
          {saving ? 'Saving…' : saved ? 'Save changes' : 'Add location'}
        </Button>
        <Button
          type='button'
          variant='outline'
          size='lg'
          disabled={saving}
          onClick={() => (conflict ? router.push(LOCATIONS_PATH) : guard.ask())}
        >
          Cancel
        </Button>
        {!saved && ownDelivery && (
          <p className='text-muted-foreground text-sm'>
            You can save with only the address and pin, and add the rest later.
          </p>
        )}
      </div>
      {warning && <SaveQuestion warning={warning} onCancel={cancel} onConfirm={confirm} />}
      <DiscardDialog
        open={guard.asking}
        onOpenChange={(open) => !open && guard.stay()}
        onDiscard={guard.leave}
        description='The changes to this location are not saved.'
      />
    </form>
  );
}
