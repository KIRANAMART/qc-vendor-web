'use client';

import { useStore } from '@tanstack/react-form';
import { FieldRow } from '@/components/form/field-row';
import { parsePoint } from '@/features/maps/lib/coordinates';
import type { LocationFormApi } from '../hooks/use-location-form';
import { RadiusField } from './radius-field';

/** 15 to 120 minutes in steps of 5. */
const MINUTES = Array.from({ length: 22 }, (_, i) => {
  const minutes = String(15 + i * 5);
  return { value: minutes, label: `${minutes} minutes` };
});

export function DeliverySection({ form }: { form: LocationFormApi }) {
  const hasPin = useStore(form.store, (state) => parsePoint(state.values) !== null);
  return (
    <section aria-labelledby='delivery-title' className='flex flex-col gap-3'>
      <h2 id='delivery-title' className='text-lg font-semibold'>
        Delivery area
      </h2>
      {!hasPin && <p className='text-muted-foreground text-sm'>Place the pin first.</p>}
      <FieldRow>
        <form.AppField name='radius_km' children={() => <RadiusField disabled={!hasPin} />} />
        <form.AppField
          name='delivery_minutes'
          children={(field) => (
            <field.SelectField
              label='Delivery time'
              placeholder='Pick a time'
              description='From order to door. Customers see this.'
              options={MINUTES}
              disabled={!hasPin}
            />
          )}
        />
      </FieldRow>
    </section>
  );
}
