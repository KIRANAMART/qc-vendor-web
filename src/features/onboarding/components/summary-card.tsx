import { Card, CardAction, CardContent, CardHeader, CardTitle, cn } from '@kiranamart/ui-web';
import Link from 'next/link';
import type { ReactNode } from 'react';

/** A titled list of saved details, with Edit while it is a draft. */
export function SummaryCard({
  title,
  rows,
  editPath,
  hasProblem = false
}: {
  title: string;
  rows: [label: string, value: ReactNode][];
  editPath?: string;
  hasProblem?: boolean;
}) {
  return (
    <Card className={cn(hasProblem && 'ring-destructive ring-2')}>
      <CardHeader>
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
        {editPath && (
          <CardAction>
            <Link
              href={editPath}
              aria-label={`Edit ${title}`}
              className='text-primary text-sm font-medium underline-offset-4 hover:underline'
            >
              Edit
            </Link>
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        <dl className='grid grid-cols-[6rem_minmax(0,1fr)] gap-x-3 gap-y-2'>
          {rows.map(([label, value]) => (
            <div key={label} className='contents'>
              <dt className='text-muted-foreground'>{label}</dt>
              <dd className='wrap-anywhere'>{value || 'Not filled in'}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
