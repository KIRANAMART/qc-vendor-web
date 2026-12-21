import { BrandLink } from './brand-link';
import { SidebarNav } from './sidebar-nav';

// Fixed sidebar on medium and larger screens.
export function AppSidebar({ permissions }: { permissions: readonly string[] }) {
  return (
    <aside className='bg-background hidden w-60 shrink-0 flex-col gap-6 border-r p-4 md:flex'>
      <BrandLink />
      <SidebarNav permissions={permissions} />
    </aside>
  );
}
