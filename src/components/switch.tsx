import { cn } from '@kiranamart/ui-web';

/** On / off that works at once. Goes to the design system when a second portal needs it. */
export function Switch({
  checked,
  onChange,
  label,
  disabled
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Read by screen readers, e.g. "Taking orders at JP Nagar". */
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type='button'
      role='switch'
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'focus-visible:ring-ring/50 relative h-6 w-10 shrink-0 cursor-pointer rounded-full transition-colors outline-none focus-visible:ring-3 disabled:cursor-default disabled:opacity-60',
        // A finger needs more than 24 pixels.
        'after:absolute after:-inset-2.5',
        checked ? 'bg-primary' : 'bg-muted-foreground'
      )}
    >
      <span
        aria-hidden='true'
        className={cn(
          'bg-background absolute top-1 left-1 size-4 rounded-full transition-transform',
          checked && 'translate-x-4'
        )}
      />
    </button>
  );
}
