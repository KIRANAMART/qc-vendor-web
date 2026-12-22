import type { ReactNode } from 'react';

export type DetailRow = [label: string, value: ReactNode];

/** Label and value pairs of something saved. */
export function DetailList({ rows }: { rows: DetailRow[] }) {
  return (
    <dl className='grid grid-cols-[6rem_minmax(0,1fr)] gap-x-3 gap-y-2'>
      {rows.map(([label, value]) => (
        <div key={label} className='contents'>
          <dt className='text-muted-foreground'>{label}</dt>
          <dd className='wrap-anywhere'>{value || 'Not filled in'}</dd>
        </div>
      ))}
    </dl>
  );
}
