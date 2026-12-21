'use client';

import { cn } from '@kiranamart/ui-web';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { modulesFor, type VendorModule } from '@/config/modules';
import { isNavItemActive } from '@/lib/nav/is-active';

type SidebarNavProps = {
  /** The signed-in user's permissions: modules they can't open are not listed (KAN-169). */
  permissions: readonly string[];
  /** Called after a link is clicked (the mobile menu uses it to close itself). */
  onNavigate?: () => void;
};

// Links to the user's vendor modules, built from the registry. Used by the desktop sidebar and
// the mobile menu. Store settings (Staff) sit under a "Settings" heading (IAM-W6.2).
export function SidebarNav({ permissions, onNavigate }: SidebarNavProps) {
  const pathname = usePathname();
  const modules = modulesFor(permissions);
  const main = modules.filter((m) => m.section === 'main');
  const settings = modules.filter((m) => m.section === 'settings');

  const item = ({ code, label, href, icon: Icon }: VendorModule) => {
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
  };

  return (
    <nav aria-label='Main' className='flex flex-col gap-4'>
      <ul className='flex flex-col gap-1'>{main.map(item)}</ul>
      {settings.length > 0 && (
        <div className='flex flex-col gap-1'>
          <p className='text-muted-foreground px-3 text-xs font-semibold tracking-wide uppercase'>
            Settings
          </p>
          <ul className='flex flex-col gap-1'>{settings.map(item)}</ul>
        </div>
      )}
    </nav>
  );
}
