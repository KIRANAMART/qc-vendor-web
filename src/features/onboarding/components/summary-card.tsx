import { Card, CardAction, CardContent, CardHeader, CardTitle, cn } from '@kiranamart/ui-web';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { DetailList } from '@/components/detail-list';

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
        <DetailList rows={rows} />
      </CardContent>
    </Card>
  );
}
