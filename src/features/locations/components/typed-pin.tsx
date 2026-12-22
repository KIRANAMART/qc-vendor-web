import { Button } from '@kiranamart/ui-web';
import { FieldRow } from '@/components/form/field-row';
import type { LocationFormApi } from '../hooks/use-location-form';

/** The position as two numbers, when there is no map or it did not load. */
export function TypedPin({
  form,
  onRetry,
  onChange
}: {
  form: LocationFormApi;
  /** Only when a map failed to load. */
  onRetry?: () => void;
  onChange: () => void;
}) {
  return (
    <>
      <div className='bg-muted flex flex-col items-center gap-3 rounded-lg border border-dashed px-4 py-8 text-center text-sm'>
        <strong className='text-base'>{onRetry ? "The map didn't load" : 'No map here yet'}</strong>
        <p className='text-muted-foreground'>
          Type the map position below{onRetry && ', or try again'}.
        </p>
        {onRetry && (
          <Button type='button' variant='outline' size='lg' onClick={onRetry}>
            Try again
          </Button>
        )}
      </div>
      <FieldRow>
        <form.AppField
          name='latitude'
          listeners={{ onBlur: onChange }}
          children={(field) => (
            <field.TextField
              label='Latitude'
              inputMode='decimal'
              placeholder='e.g. 12.9279'
              description='In Google Maps, press and hold on your shop'
              autoComplete='off'
            />
          )}
        />
        <form.AppField
          name='longitude'
          listeners={{ onBlur: onChange }}
          children={(field) => (
            <field.TextField
              label='Longitude'
              inputMode='decimal'
              placeholder='e.g. 77.5838'
              autoComplete='off'
            />
          )}
        />
      </FieldRow>
    </>
  );
}
