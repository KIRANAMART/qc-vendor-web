'use client';

import { FieldError } from '@kiranamart/ui-web';
import { CheckRow } from '@/components/check-row';
import { LocationStatusBadge } from '@/features/locations/components/location-status-badge';
import type { OwnLocation } from '@/features/locations/types';

export function PlaceChoice({
  legend = 'Where?',
  locations,
  picked,
  disabled,
  error,
  onChange
}: {
  legend?: string;
  locations: OwnLocation[];
  picked: string[];
  disabled: boolean;
  error: string | null;
  onChange: (picked: string[]) => void;
}) {
  return (
    <fieldset aria-describedby={error ? 'places-error' : undefined}>
      <legend className='mb-1 font-medium'>{legend}</legend>
      <div className='divide-y border-y'>
        {locations.map(({ id, name, status }) => (
          <CheckRow
            key={id}
            label={name}
            hint={status === 'setup' ? 'Not taking orders yet' : undefined}
            end={status && <LocationStatusBadge status={status} />}
            checked={picked.includes(id)}
            disabled={disabled}
            invalid={error !== null}
            onChange={(on) => onChange(on ? [...picked, id] : picked.filter((p) => p !== id))}
          />
        ))}
      </div>
      {error && <FieldError id='places-error' errors={[{ message: error }]} />}
    </fieldset>
  );
}
