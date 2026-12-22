import { Button } from '@kiranamart/ui-web';

/** Back and the main button. On phones the main one comes first, both full width. */
export function StepActions({
  label,
  loading,
  disabled = false,
  onBack
}: {
  label: string;
  loading: boolean;
  disabled?: boolean;
  onBack?: () => void;
}) {
  return (
    <div className='flex flex-col-reverse gap-2 border-t pt-4 md:flex-row md:justify-between'>
      {onBack ? (
        <Button
          type='button'
          variant='outline'
          size='lg'
          className='h-11 px-5'
          disabled={loading || disabled}
          onClick={onBack}
        >
          Back
        </Button>
      ) : (
        <span />
      )}
      <Button type='submit' size='lg' className='h-11 px-5' loading={loading} disabled={disabled}>
        {label}
      </Button>
    </div>
  );
}
