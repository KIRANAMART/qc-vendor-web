import Link from 'next/link';
import { Fragment } from 'react';

/** "Settings / Staff / New" above a page title (IAM-W6.2/W6.3). The last item is the page itself. */
export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label='Breadcrumb' className='text-muted-foreground text-sm'>
      <ol className='flex flex-wrap items-center gap-1'>
        {items.map((item, i) => (
          <Fragment key={item.label}>
            {i > 0 && <li aria-hidden='true'>/</li>}
            <li>
              {item.href ? (
                <Link
                  href={item.href}
                  className='hover:text-foreground underline-offset-4 hover:underline'
                >
                  {item.label}
                </Link>
              ) : (
                <span aria-current={i === items.length - 1 ? 'page' : undefined}>{item.label}</span>
              )}
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  );
}
