import { Button } from '@kiranamart/ui-web';
import { Plus, X } from 'lucide-react';
import { RadioCardsField } from '@/components/form/radio-cards-field';
import type { RequestFormApi } from '../hooks/use-request-form';
import { EMPTY_SIZE, type RequestRules } from '../lib/values';
import { FormSection } from './form-section';

const SOLD_AS = [
  { value: 'packed', label: 'Packed', description: 'Closed pack with a label and an MRP' },
  { value: 'loose', label: 'Loose', description: 'You weigh or count it' }
];

export function SizesSection({
  form,
  options,
  medicine,
  loose
}: {
  form: RequestFormApi;
  options: RequestRules['options'];
  medicine: boolean;
  loose: boolean;
}) {
  const units = options.units.map((unit) => ({ value: unit, label: unit }));
  return (
    <FormSection title='Sizes' help='Every size you sell of this product.'>
      {!medicine && (
        <form.AppField
          name='sold_as'
          children={() => <RadioCardsField label='Sold as' options={SOLD_AS} />}
        />
      )}
      <form.AppField
        name='sizes'
        mode='array'
        children={(sizes) => (
          <div className='flex flex-col items-start gap-3'>
            {sizes.state.value.map((_, i) => (
              <div
                // oxlint-disable-next-line react/no-array-index-key -- rows have no id, and all state is in the form
                key={i}
                role='group'
                aria-label={`Size ${i + 1}`}
                className='grid w-full grid-cols-2 items-start gap-3 rounded-xl border p-3 md:grid-cols-[6.5rem_7rem_8.5rem_minmax(0,1fr)_2.5rem] md:border-0 md:p-0'
              >
                <form.AppField
                  name={`sizes[${i}].size`}
                  children={(field) => (
                    <field.TextField
                      label='Size'
                      placeholder='500'
                      inputMode='decimal'
                      maxLength={10}
                      autoComplete='off'
                    />
                  )}
                />
                <form.AppField
                  name={`sizes[${i}].unit`}
                  children={(field) => (
                    <field.SelectField label='Unit' placeholder='Pick' options={units} />
                  )}
                />
                <div className='col-span-2 md:col-span-1'>
                  <form.AppField
                    name={`sizes[${i}].mrp`}
                    children={(field) => (
                      <field.TextField
                        label={loose ? 'Usual price' : 'MRP'}
                        placeholder='₹'
                        inputMode='decimal'
                        maxLength={12}
                        autoComplete='off'
                      />
                    )}
                  />
                </div>
                <div className='col-span-2 empty:hidden md:col-span-1 md:empty:block'>
                  {!loose && (
                    <form.AppField
                      name={`sizes[${i}].barcode`}
                      children={(field) => (
                        <field.TextField
                          label='Barcode (optional)'
                          placeholder='Number under the bars'
                          inputMode='numeric'
                          maxLength={20}
                          autoComplete='off'
                        />
                      )}
                    />
                  )}
                </div>
                {sizes.state.value.length > 1 && (
                  <Button
                    type='button'
                    variant='outline'
                    size='icon'
                    aria-label={`Remove size ${i + 1}`}
                    className='size-10 md:mt-6'
                    onClick={() => sizes.removeValue(i)}
                  >
                    <X aria-hidden='true' />
                  </Button>
                )}
              </div>
            ))}
            {sizes.state.value.length < options.limits.sizes && (
              <Button
                type='button'
                variant='outline'
                size='lg'
                onClick={() => sizes.pushValue({ ...EMPTY_SIZE })}
              >
                <Plus aria-hidden='true' />
                Add another size
              </Button>
            )}
          </div>
        )}
      />
    </FormSection>
  );
}
