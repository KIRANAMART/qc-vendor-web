import { Button, cn } from '@kiranamart/ui-web';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';

/** The square of one photo, with its name and what is going on under it. */
export function PhotoBox({
  title,
  note,
  tone,
  children,
  onRemove
}: {
  title: string;
  note: ReactNode;
  tone: 'done' | 'empty' | 'problem';
  children: ReactNode;
  onRemove?: () => void;
}) {
  return (
    <li className='flex w-32 flex-col gap-1 text-xs'>
      <div
        className={cn(
          'relative flex size-32 items-center justify-center overflow-hidden rounded-lg border',
          tone === 'empty' && 'border-input border-2 border-dashed',
          tone === 'problem' && 'border-destructive border-2',
          tone === 'done' && 'bg-muted'
        )}
      >
        {children}
        {onRemove && (
          <Button
            type='button'
            variant='outline'
            size='icon'
            aria-label={`Remove ${title}`}
            className='bg-background absolute top-1 right-1'
            onClick={onRemove}
          >
            <X aria-hidden='true' />
          </Button>
        )}
      </div>
      <span className='text-sm font-semibold wrap-anywhere'>{title}</span>
      <span className={tone === 'problem' ? 'text-destructive' : 'text-muted-foreground'}>
        {note}
      </span>
    </li>
  );
}
