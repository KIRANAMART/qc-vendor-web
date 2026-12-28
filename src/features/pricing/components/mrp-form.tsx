'use client';

import {
  Button,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Input,
  SheetFooter
} from '@kiranamart/ui-web';
import { useId, useRef } from 'react';
import { FormAlert } from '@/features/auth/components/form-alert';
import { PhotoSlot } from '@/features/listings/requests/components/photo-slot';
import { formatPaise } from '@/features/listings/shared/lib/money';
import { focusFirstProblem } from '@/lib/focus-first-problem';
import { useMrpForm } from '../hooks/use-mrp-form';
import type { VendorPrice } from '../types';
import { PanelProduct } from './price-panel';

/** New packs have a higher MRP printed: the vendor tells us, our staff check the photo. */
export function MrpForm({
  price,
  onDirty,
  onSent
}: {
  price: VendorPrice & { mrp_paise: number };
  onDirty: (dirty: boolean) => void;
  onSent: () => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const id = useId();
  const form = useMrpForm({
    listingId: price.listing_id,
    catalogMrp: price.mrp_paise,
    onProblems: () => focusFirstProblem(formRef.current),
    onSent
  });
  const { problems, pending, photo, uploads } = form;
  const upload = uploads.uploads[0];
  return (
    <form
      ref={formRef}
      noValidate
      aria-label='Ask for a new MRP'
      className='flex min-h-0 flex-1 flex-col'
      onChange={() => onDirty(true)}
      onSubmit={(event) => {
        event.preventDefault();
        void form.submit();
      }}
    >
      <div className='flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 pb-4 text-sm'>
        <PanelProduct price={price} note={`MRP in our catalog ${formatPaise(price.mrp_paise)}`} />
        {form.failure && <FormAlert>{form.failure}</FormAlert>}
        <p>
          Do your new packs have a higher MRP printed on them? Tell us the new MRP and we check it.
        </p>
        <Field data-invalid={problems.mrp !== undefined}>
          <FieldLabel htmlFor={id}>MRP on the pack, ₹</FieldLabel>
          <Input
            id={id}
            inputMode='decimal'
            autoComplete='off'
            maxLength={12}
            disabled={pending}
            value={form.mrp}
            aria-invalid={problems.mrp !== undefined || undefined}
            aria-describedby={problems.mrp ? `${id}-error` : `${id}-help`}
            onChange={(event) => form.setMrp(event.target.value)}
          />
          <FieldDescription id={`${id}-help`}>With all taxes, as printed</FieldDescription>
          {problems.mrp && <FieldError id={`${id}-error`}>{problems.mrp}</FieldError>}
        </Field>
        <ul aria-label='Photo' className='flex gap-4'>
          <PhotoSlot
            title='Photo of the printed MRP'
            required
            missing={problems.uploadId}
            photo={photo ?? undefined}
            preview={photo ? uploads.previews[photo.id] : undefined}
            upload={upload}
            onPick={(file) => {
              onDirty(true);
              uploads.send('front', file);
            }}
            onRemove={() => form.setPhoto(null)}
            onDrop={() => upload && uploads.drop(upload.key)}
          />
          <li className='text-muted-foreground flex-1 text-xs'>
            The printed MRP must be readable. JPG, PNG or WebP, at least 800 x 800 px, up to 10 MB.
          </li>
        </ul>
        <FormAlert tone='info'>
          Old packs may never be sold above the MRP printed on them. Raise your price only when the
          old packs are gone.
        </FormAlert>
      </div>
      <SheetFooter className='border-t'>
        <Button
          type='submit'
          size='lg'
          className='h-11'
          loading={pending}
          disabled={pending || uploads.busy}
        >
          {pending ? 'Sending…' : uploads.busy ? 'Uploading the photo…' : 'Send request'}
        </Button>
      </SheetFooter>
    </form>
  );
}
