import { Button, SheetFooter } from '@kiranamart/ui-web';

/** Save and Cancel of a side panel. */
export function PanelFooter({
  label,
  pendingLabel = 'Saving…',
  pending,
  disabled,
  onCancel
}: {
  label: string;
  pendingLabel?: string;
  pending: boolean;
  disabled?: boolean;
  onCancel: () => void;
}) {
  return (
    <SheetFooter className='flex-row border-t'>
      <Button
        type='button'
        variant='outline'
        size='lg'
        className='h-11'
        disabled={pending}
        onClick={onCancel}
      >
        Cancel
      </Button>
      <Button
        type='submit'
        size='lg'
        className='h-11 flex-1'
        loading={pending}
        disabled={pending || disabled}
      >
        {pending ? pendingLabel : label}
      </Button>
    </SheetFooter>
  );
}
