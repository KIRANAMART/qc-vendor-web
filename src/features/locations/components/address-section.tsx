import { CodeField } from '@/components/form/code-field';
import { FieldRow } from '@/components/form/field-row';
import { MobileField } from '@/components/form/mobile-field';
import type { LocationFormApi } from '../hooks/use-location-form';
import { CityBox } from './city-box';

export function AddressSection({ form, city }: { form: LocationFormApi; city: string }) {
  return (
    <section aria-labelledby='address-title' className='flex min-w-0 flex-col gap-5'>
      <h2 id='address-title' className='text-lg font-semibold'>
        Shop address
      </h2>
      <form.AppField
        name='name'
        children={(field) => (
          <field.TextField
            label='Location name'
            placeholder='e.g. Jayanagar 4th Block'
            description='Your staff and our riders see this'
            maxLength={60}
            autoFocus
          />
        )}
      />
      <form.AppField
        name='building_street'
        children={(field) => (
          <field.TextField
            label='Building and street'
            placeholder='Shop number, building, street'
            maxLength={160}
          />
        )}
      />
      <FieldRow>
        <form.AppField
          name='area'
          children={(field) => (
            <field.TextField label='Area' placeholder='e.g. Jayanagar' maxLength={60} />
          )}
        />
        <form.AppField
          name='pincode'
          children={() => (
            <CodeField label='Pincode' placeholder='6 digits' length={6} digitsOnly />
          )}
        />
      </FieldRow>
      <FieldRow>
        <CityBox city={city} />
        <form.AppField
          name='landmark'
          children={(field) => (
            <field.TextField
              label='Landmark (optional)'
              placeholder='e.g. Opposite the park'
              maxLength={80}
            />
          )}
        />
      </FieldRow>
      <FieldRow>
        <form.AppField
          name='contact_name'
          children={(field) => (
            <field.TextField label='Contact person' placeholder='Full name' maxLength={120} />
          )}
        />
        <form.AppField
          name='contact_phone'
          children={() => (
            <MobileField label='Contact mobile' description='For our staff and riders' />
          )}
        />
      </FieldRow>
    </section>
  );
}
