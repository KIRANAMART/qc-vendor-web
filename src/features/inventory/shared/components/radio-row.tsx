import { cn } from '@kiranamart/ui-web';

/** One choice of a few; the whole row can be tapped. */
export function RadioRow({
  name,
  label,
  hint,
  checked,
  onPick
}: {
  name: string;
  label: string;
  hint?: string;
  checked: boolean;
  onPick: () => void;
}) {
  return (
    <label
      className={cn(
        'flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-3 py-2',
        checked && 'border-primary bg-primary/10'
      )}
    >
      <input
        type='radio'
        name={name}
        className='accent-primary size-4'
        checked={checked}
        onChange={onPick}
      />
      <span className='flex flex-col'>
        <span className='font-medium'>{label}</span>
        {hint && <span className='text-muted-foreground text-xs'>{hint}</span>}
      </span>
    </label>
  );
}
