'use client';

import { SelectField } from '@kiranamart/ui-web';
import { useRegistrationCities } from '../api/use-registration-cities';
import type { OwnApplication } from '../types';

/** Live and coming soon cities. The saved city shows also before the list is loaded. */
export function CityField({ saved }: { saved: OwnApplication['business'] }) {
  const cities = useRegistrationCities();
  const options = cities.data?.map((city) => ({
    value: city.id,
    label: city.status === 'live' ? city.name : `${city.name} (coming soon)`
  }));
  const fallback =
    saved.city_id && saved.city_name ? [{ value: saved.city_id, label: saved.city_name }] : [];
  return (
    <div className='flex flex-col gap-1'>
      <SelectField
        label='City'
        placeholder={cities.isPending ? 'Loading cities…' : 'Pick a city'}
        description='Not listed? We are not there yet.'
        options={options ?? fallback}
      />
      {cities.isError && (
        <p role='alert' className='text-destructive text-sm'>
          Couldn&apos;t load the cities.{' '}
          <button
            type='button'
            className='font-medium underline underline-offset-4'
            onClick={() => void cities.refetch()}
          >
            Try again
          </button>
        </p>
      )}
    </div>
  );
}
