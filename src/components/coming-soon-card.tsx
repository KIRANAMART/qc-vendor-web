import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@kiranamart/ui-web';
import type { LucideIcon } from 'lucide-react';

type ComingSoonCardProps = {
  icon: LucideIcon;
  title: string;
  description: string;
};

// Empty state for a module whose screens are not built yet.
export function ComingSoonCard({ icon: Icon, title, description }: ComingSoonCardProps) {
  return (
    <Card className='max-w-xl'>
      <CardHeader>
        <Icon aria-hidden='true' className='text-primary size-8' />
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <p className='text-muted-foreground text-sm'>Coming soon.</p>
      </CardContent>
    </Card>
  );
}
