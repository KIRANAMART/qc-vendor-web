import { cn } from '@kiranamart/ui-web';
import type { Option } from '../../types';
import type { RequestFormApi } from '../hooks/use-request-form';
import type { RequestRules } from '../lib/values';
import { FormSection } from './form-section';

const items = (options: Option[]) => options.map(({ code, label }) => ({ value: code, label }));

/** Food type and shelf life are only asked for food: the backend refuses them for the rest. */
export function KeepingSection({
  form,
  options,
  food
}: {
  form: RequestFormApi;
  options: RequestRules['options'];
  food: boolean;
}) {
  return (
    <FormSection title='Keeping it'>
      <div
        className={cn('grid items-start gap-5 md:grid-cols-2 md:gap-4', food && 'xl:grid-cols-4')}
      >
        {food && (
          <form.AppField
            name='food_type'
            children={(field) => (
              <field.SelectField
                label='Food type'
                placeholder='Pick one'
                description='Green mark: veg. Brown mark: non-veg'
                options={items(options.food_types)}
              />
            )}
          />
        )}
        <form.AppField
          name='storage'
          children={(field) => (
            <field.SelectField
              label='Storage'
              placeholder='Pick one'
              description='How it must be kept'
              options={items(options.storages)}
            />
          )}
        />
        {food && (
          <form.AppField
            name='shelf_life'
            children={(field) => (
              <field.TextField
                label='Shelf life in days'
                placeholder='e.g. 180'
                description='From packing to best before'
                inputMode='numeric'
                maxLength={5}
                autoComplete='off'
              />
            )}
          />
        )}
        <form.AppField
          name='country_of_origin'
          children={(field) => (
            <field.SelectField
              label='Country of origin'
              placeholder='Pick one'
              options={items(options.countries)}
            />
          )}
        />
      </div>
    </FormSection>
  );
}
