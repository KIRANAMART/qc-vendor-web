import { cn } from '@kiranamart/ui-web';
import Link from 'next/link';

export interface ListTab {
  value: string;
  label: string;
  href: string;
  /** Left out while the first page loads. */
  count?: number;
}

/** Links, because each tab is its own address. They scroll sideways on a phone. */
export function ListTabs({
  label,
  tabs,
  current
}: {
  label: string;
  tabs: ListTab[];
  current: string;
}) {
  return (
    <nav aria-label={label} className='-mx-4 overflow-x-auto border-b px-4 md:mx-0 md:px-0'>
      <ul className='flex gap-1'>
        {tabs.map(({ value, label: text, href, count }) => (
          <li key={value}>
            <Link
              href={href}
              replace
              scroll={false}
              aria-current={value === current ? 'page' : undefined}
              className={cn(
                'flex min-h-11 items-center gap-1.5 border-b-2 px-3 text-sm whitespace-nowrap',
                value === current
                  ? 'border-primary text-primary font-semibold'
                  : 'text-muted-foreground hover:text-foreground border-transparent'
              )}
            >
              {text}
              {count !== undefined && <span className='tabular-nums'>{count}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
