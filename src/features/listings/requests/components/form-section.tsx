import { useId, type ReactNode } from 'react';

export function FormSection({
  title,
  help,
  children
}: {
  title: string;
  help?: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className='flex min-w-0 flex-col gap-4'>
      <div className='flex flex-col gap-1'>
        <h2 id={id} className='text-lg font-semibold'>
          {title}
        </h2>
        {help && <p className='text-muted-foreground max-w-3xl text-sm'>{help}</p>}
      </div>
      {children}
    </section>
  );
}
