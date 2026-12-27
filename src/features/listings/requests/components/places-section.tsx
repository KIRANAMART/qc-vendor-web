'use client';

import { useFieldContext, useFieldInvalid } from '@kiranamart/ui-web';
import type { OwnLocation } from '@/features/locations/types';
import { PlaceChoice } from '../../catalog/components/place-choice';
import { FormSection } from './form-section';

export function PlacesSection({ locations }: { locations: OwnLocation[] }) {
  const field = useFieldContext<string[]>();
  const isInvalid = useFieldInvalid();
  const [error] = field.state.meta.errors as Array<{ message?: string } | undefined>;
  return (
    <FormSection
      title='Where will you sell it?'
      help='After approval it is added there. You set price and stock then.'
    >
      <div className='max-w-xl text-sm'>
        <PlaceChoice
          legend='Locations'
          locations={locations}
          picked={field.state.value}
          disabled={false}
          error={isInvalid ? (error?.message ?? null) : null}
          onChange={field.handleChange}
        />
      </div>
    </FormSection>
  );
}
