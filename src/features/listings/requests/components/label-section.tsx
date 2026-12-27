import { CodeField } from '@/components/form/code-field';
import { FieldRow } from '@/components/form/field-row';
import type { RequestFormApi } from '../hooks/use-request-form';
import { FormSection } from './form-section';

export function LabelSection({ form, food }: { form: RequestFormApi; food: boolean }) {
  return (
    <FormSection
      title='From the label'
      help='Fill in what you can. We read the rest from the photo of the back.'
    >
      <FieldRow>
        <form.AppField
          name='maker'
          children={(field) => (
            <field.TextareaField
              label='Name and address of the maker (optional)'
              placeholder='As on the label'
              maxLength={300}
            />
          )}
        />
        <form.AppField
          name='ingredients'
          children={(field) => (
            <field.TextareaField
              label='Ingredients (optional)'
              placeholder='As on the label'
              maxLength={2000}
            />
          )}
        />
        <form.AppField
          name='care'
          children={(field) => (
            <field.TextField
              label='Customer care of the maker (optional)'
              placeholder='Phone or email'
              maxLength={200}
              autoComplete='off'
            />
          )}
        />
        {food && (
          <form.AppField
            name='fssai'
            children={() => (
              <CodeField
                label='FSSAI licence of the maker (optional)'
                description="The maker's, not yours"
                placeholder='14 digits'
                length={14}
                digitsOnly
              />
            )}
          />
        )}
      </FieldRow>
    </FormSection>
  );
}
