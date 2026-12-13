'use client';

import { cn } from '@kiranamart/ui-web';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { VENDOR_MODULES } from '@/config/modules';
import { isNavItemActive } from '@/lib/nav/is-active';

type SidebarNavProps = {
  /** Called after a link is clicked (the mobile menu uses it to close itself). */
  onNavigate?: () => void;
};

// Links to every vendor module, built from the registry. Used by the desktop sidebar and the mobile menu.
export function SidebarNav({ onNavigate }: SidebarNavProps) {
  const pathname = usePathname();
  return (
    <nav aria-label='Main'>
      <ul className='flex flex-col gap-1'>
        {VENDOR_MODULES.map(({ code, label, href, icon: Icon }) => {
          const active = isNavItemActive(pathname, href);
          return (
            <li key={code}>
              <Link
                href={href}
                onClick={onNavigate}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  active
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                <Icon aria-hidden='true' className='size-4' />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
