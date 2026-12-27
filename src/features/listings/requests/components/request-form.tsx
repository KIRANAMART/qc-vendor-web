'use client';

import { Button } from '@kiranamart/ui-web';
import { useStore } from '@tanstack/react-form';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, type ReactNode } from 'react';
import { DiscardDialog } from '@/components/discard-dialog';
import { FormAlert } from '@/features/auth/components/form-alert';
import type { OwnLocation } from '@/features/locations/types';
import { focusFirstProblem } from '@/lib/focus-first-problem';
import { removeDraft, writeDraft } from '@/lib/forms/draft';
import { useLeaveGuard } from '@/lib/forms/use-leave-guard';
import { addPath, requestPath } from '../../shared/lib/paths';
import type { AgainRequestBody, ProductRequest } from '../../types';
import { usePhotoUploads } from '../hooks/use-photo-uploads';
import { useRequestForm } from '../hooks/use-request-form';
import { categoryOf, type RequestRules, type RequestValues } from '../lib/values';
import { KeepingSection } from './keeping-section';
import { LabelSection } from './label-section';
import { LeaveDialog } from './leave-dialog';
import { PhotosSection } from './photos-section';
import { PlacesSection } from './places-section';
import { ProductSection } from './product-section';
import { SizesSection } from './sizes-section';

/** One form for a new request and for sending one again (CAT-W4.2). */
export function RequestForm({
  initial,
  rules,
  locations,
  send,
  sendLabel,
  backTo,
  draft,
  children
}: {
  initial: RequestValues;
  rules: RequestRules;
  locations: OwnLocation[];
  send: (body: AgainRequestBody) => Promise<ProductRequest>;
  sendLabel: string;
  backTo: string;
  /** Name of the draft kept in this browser. Without it, leaving throws the changes away. */
  draft?: string;
  /** Banner above the form. */
  children?: ReactNode;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const { form, problem, sending, submit } = useRequestForm({
    initial,
    rules,
    send,
    onProblems: () => focusFirstProblem(formRef.current),
    onSent: ({ number }) => {
      if (draft) removeDraft(draft);
      router.replace(`${requestPath(number)}?sent=1`);
    }
  });
  const uploads = usePhotoUploads((photo) =>
    form.setFieldValue('photos', (old) => [
      ...old.filter(({ kind }) => kind === 'other' || kind !== photo.kind),
      photo
    ])
  );
  const values = useStore(form.store, (state) => state.values);
  const dirty = useStore(form.store, (state) => !state.isDefaultValue);
  const guard = useLeaveGuard((dirty || uploads.busy) && !sending, backTo);
  const category = categoryOf(rules, values.category_id);
  const medicine = category?.medicine ?? false;
  // Most products are food, so its questions are there until a category says otherwise.
  const food = category?.food ?? true;
  const loose = values.sold_as === 'loose';

  useEffect(() => {
    if (draft && dirty) writeDraft(draft, values);
  }, [draft, dirty, values]);
  // The Send button is far below the message.
  useEffect(() => {
    if (problem) alertRef.current?.scrollIntoView({ block: 'center' });
  }, [problem]);

  return (
    <form
      ref={formRef}
      noValidate
      className='flex flex-col gap-8'
      onSubmit={(event) => {
        event.preventDefault();
        if (!uploads.busy) submit();
      }}
    >
      <div ref={alertRef} className='flex flex-col gap-3 empty:hidden'>
        {children}
        {problem && (
          <FormAlert>
            {problem.duplicate ? (
              <>
                <strong>{problem.text}</strong> Remove it here, or{' '}
                <Link
                  href={addPath(problem.duplicate.product_id)}
                  className='font-medium underline underline-offset-4'
                >
                  add {problem.duplicate.name} from the catalog
                </Link>{' '}
                instead.
              </>
            ) : (
              problem.text
            )}
            {problem.next && (
              <>
                {' '}
                <Link
                  href={requestPath(problem.next)}
                  className='font-medium underline underline-offset-4'
                >
                  Open {problem.next}
                </Link>
              </>
            )}
          </FormAlert>
        )}
      </div>
      <fieldset disabled={sending} className='flex min-w-0 flex-col gap-8'>
        <form.AppField
          name='photos'
          children={() => (
            <PhotosSection uploads={uploads} loose={loose} max={rules.options.limits.photos} />
          )}
        />
        <ProductSection
          form={form}
          rules={rules}
          medicine={medicine}
          unbranded={values.unbranded}
        />
        <SizesSection form={form} options={rules.options} medicine={medicine} loose={loose} />
        <KeepingSection form={form} options={rules.options} food={food} />
        {!loose && <LabelSection form={form} food={food} />}
        {!rules.dark && (
          <form.AppField
            name='location_ids'
            children={() => <PlacesSection locations={locations} />}
          />
        )}
      </fieldset>
      <div className='flex flex-col gap-2 border-t pt-4 sm:flex-row sm:items-center'>
        <Button type='submit' size='lg' loading={sending} disabled={uploads.busy}>
          {sending ? 'Sending…' : sendLabel}
        </Button>
        <Button type='button' variant='outline' size='lg' disabled={sending} onClick={guard.ask}>
          Cancel
        </Button>
        {uploads.busy && (
          <p role='status' className='text-muted-foreground text-sm'>
            Wait until the photos are uploaded.
          </p>
        )}
      </div>
      {draft ? (
        <LeaveDialog
          open={guard.asking}
          onStay={guard.stay}
          onKeep={guard.leave}
          onDelete={() => {
            removeDraft(draft);
            guard.leave();
          }}
        />
      ) : (
        <DiscardDialog
          open={guard.asking}
          onOpenChange={(open) => !open && guard.stay()}
          onDiscard={guard.leave}
          description='Your changes are not sent.'
        />
      )}
    </form>
  );
}
