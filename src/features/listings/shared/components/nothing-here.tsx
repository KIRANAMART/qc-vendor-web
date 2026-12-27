import type { ReactNode } from 'react';

/** Empty list, no results, nothing to do: a title, one line, and the way on. */
export function NothingHere({
  title,
  children,
  action
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className='flex flex-col items-center gap-3 rounded-xl border border-dashed px-4 py-12 text-center'>
      <h2 className='text-lg font-semibold'>{title}</h2>
      <p className='text-muted-foreground max-w-md text-sm'>{children}</p>
      {action}
    </div>
  );
}
