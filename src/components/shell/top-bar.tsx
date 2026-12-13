import { Badge } from '@kiranamart/ui-web';
import { BrandLink } from './brand-link';
import { MobileNav } from './mobile-nav';

// Top bar of every portal page. Store switcher and the vendor's account menu come with vendor auth.
export function TopBar() {
  return (
    <header className='bg-background sticky top-0 z-10 flex h-14 items-center gap-2 border-b px-4'>
      <MobileNav />
      <div className='md:hidden'>
        <BrandLink />
      </div>
      <div className='ml-auto'>
        <Badge variant='secondary'>Vendor portal</Badge>
      </div>
    </header>
  );
}
