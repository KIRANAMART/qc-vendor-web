import { FormAlert } from '@/features/auth/components/form-alert';
import { FieldRow } from '@/components/form/field-row';
import type { RequestFormApi } from '../hooks/use-request-form';
import type { RequestRules } from '../lib/values';
import { BrandField } from './brand-field';
import { CategoryField } from './category-field';
import { FormSection } from './form-section';

export function ProductSection({
  form,
  rules,
  medicine,
  unbranded
}: {
  form: RequestFormApi;
  rules: RequestRules;
  medicine: boolean;
  unbranded: boolean;
}) {
  return (
    <FormSection title='Product'>
      <FieldRow>
        <form.AppField
          name='name'
          children={(field) => (
            <field.TextField
              label='Product name'
              placeholder='e.g. Ragi Flour'
              description='Without the brand and the size'
              maxLength={120}
              autoComplete='off'
            />
          )}
        />
        <div className='flex flex-col gap-3'>
          <form.AppField name='brand_name' children={() => <BrandField disabled={unbranded} />} />
          <form.AppField
            name='unbranded'
            listeners={{ onChange: ({ value }) => value && form.setFieldValue('brand_name', '') }}
            children={(field) => <field.CheckboxField label='It has no brand' />}
          />
        </div>
      </FieldRow>
      <FieldRow>
        <form.AppField
          name='category_id'
          listeners={{
            // Medicines are only sold in closed packs, so the choice is not shown for them.
            onChange: ({ value }) =>
              rules.categories.find(({ id }) => id === value)?.medicine &&
              form.setFieldValue('sold_as', 'packed')
          }}
          children={() => <CategoryField categories={rules.categories} />}
        />
      </FieldRow>
      {medicine && (
        <FormAlert tone='info'>
          <form.AppField
            name='no_prescription_needed'
            children={(field) => (
              <field.CheckboxField
                label='It is sold without a prescription'
                description='We check this. Medicines that need a prescription are not sold here.'
              />
            )}
          />
        </FormAlert>
      )}
    </FormSection>
  );
}
