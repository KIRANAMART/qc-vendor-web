import { cn } from '@kiranamart/ui-web';
import { Check, Circle } from 'lucide-react';
import Link from 'next/link';

export function SetupStep({
  done,
  title,
  text,
  link
}: {
  done: boolean;
  title: string;
  text?: string;
  /** Where to do it, only while it is open. */
  link?: { href: string; label: string };
}) {
  const Icon = done ? Check : Circle;
  return (
    <li className='flex items-start gap-3 py-3 first:pt-0 last:pb-0'>
      <Icon
        aria-hidden='true'
        className={cn('mt-0.5 size-4 shrink-0', done ? 'text-primary' : 'text-muted-foreground')}
      />
      <div className='flex flex-1 flex-col'>
        <span className='font-medium'>
          {title}
          {done && <span className='sr-only'> (done)</span>}
        </span>
        {(done || text) && <span className='text-muted-foreground'>{done ? 'Done' : text}</span>}
      </div>
      {!done && link && (
        <Link href={link.href} className='text-primary font-medium underline underline-offset-4'>
          {link.label}
        </Link>
      )}
    </li>
  );
}
