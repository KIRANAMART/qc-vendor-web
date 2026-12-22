'use client';

import { Badge, cn } from '@kiranamart/ui-web';
import type { ReactNode } from 'react';
import { documentOf } from '../config/documents';
import { CHANGE_REASONS, ITEM_TITLES } from '../config/labels';
import type { OpenChange } from '../lib/changes';

/** One thing to fix: the reason and message staff wrote, word for word, and the fields for it. */
export function ChangeCard({
  change: { item, asked },
  ready,
  showOpen,
  fields,
  slot
}: {
  change: OpenChange;
  ready: boolean;
  showOpen: boolean;
  fields: ReactNode[];
  slot?: ReactNode;
}) {
  const open = showOpen && !ready;
  return (
    <section
      aria-label={ITEM_TITLES[item]}
      data-not-fixed={open || undefined}
      className={cn(
        'flex flex-col gap-4 rounded-xl border p-3 md:p-4',
        open && 'border-destructive border-2'
      )}
    >
      <div className='flex items-center justify-between gap-2'>
        <h2 className='font-semibold'>{ITEM_TITLES[item]}</h2>
        <Badge variant={ready ? 'success' : 'warning'}>{ready ? 'Ready' : 'To fix'}</Badge>
      </div>
      <p className='border-warning/40 bg-warning/10 rounded-lg border px-3 py-2 text-sm'>
        {asked ? (
          <>
            <strong>{CHANGE_REASONS[asked.reason]}.</strong> {asked.message}
          </>
        ) : (
          'We need this file now, because you changed what you sell.'
        )}
      </p>
      <div className={cn('grid items-start gap-4', slot && 'md:grid-cols-[minmax(0,1fr)_20rem]')}>
        {fields.length > 0 && (
          <div className={cn('grid items-start gap-3', fields.length > 1 && 'md:grid-cols-2')}>
            {fields}
          </div>
        )}
        {slot}
      </div>
      {open && (
        <p role='alert' className='text-destructive text-sm'>
          {documentOf(item)
            ? 'Add a clearer file or correct a detail'
            : 'Correct this to send it again'}
        </p>
      )}
    </section>
  );
}
