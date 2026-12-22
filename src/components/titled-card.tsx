import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@kiranamart/ui-web';
import type { ReactNode } from 'react';

export function TitledCard({
  title,
  action,
  children
}: {
  title: string;
  /** Right of the title, e.g. a badge. */
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
        {action && <CardAction>{action}</CardAction>}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}
