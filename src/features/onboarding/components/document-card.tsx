import { cn } from '@kiranamart/ui-web';
import type { ReactNode } from 'react';
import { DOCUMENTS } from '../config/documents';
import type { DocumentType } from '../types';

/** One document: what it is and its typed numbers on the left, its file on the right. */
export function DocumentCard({
  type,
  fields = [],
  slot
}: {
  type: DocumentType;
  fields?: ReactNode[];
  slot: ReactNode;
}) {
  const { title, hint } = DOCUMENTS[type];
  return (
    <section
      aria-label={title}
      className='grid items-start gap-4 rounded-xl border p-3 md:grid-cols-[minmax(0,1fr)_20rem] md:p-4'
    >
      <div className='flex min-w-0 flex-col gap-3'>
        <div>
          <h2 className='font-semibold'>{title}</h2>
          <p className='text-muted-foreground text-sm'>{hint}</p>
        </div>
        {fields.length > 0 && (
          <div className={cn('grid items-start gap-3', fields.length > 1 && 'md:grid-cols-2')}>
            {fields}
          </div>
        )}
      </div>
      {slot}
    </section>
  );
}
