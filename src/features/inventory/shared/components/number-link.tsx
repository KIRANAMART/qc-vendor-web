import { cn } from '@kiranamart/ui-web';
import type { ReactNode } from 'react';

/** A number that opens a panel, e.g. the pieces in orders. */
export function NumberLink({
  label,
  onClick,
  className,
  children
}: {
  /** Read by screen readers, e.g. "Orders with Onion, 1 kg: 3". */
  label: string;
  onClick: () => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <button
      type='button'
      aria-label={label}
      onClick={onClick}
      className={cn(
        'text-primary -m-2 cursor-pointer p-2 tabular-nums underline underline-offset-4',
        className
      )}
    >
      {children}
    </button>
  );
}
