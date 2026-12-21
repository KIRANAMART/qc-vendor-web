import { AccountMenu } from '@/features/auth/components/account-menu';
import type { VendorUser } from '@/lib/auth/types';
import { BrandLink } from './brand-link';
import { MobileNav } from './mobile-nav';

// Top bar of every portal page: menu (phone), store name and the account menu with Sign out.
export function TopBar({ user, storeName }: { user: VendorUser; storeName: string | null }) {
  return (
    <header className='bg-background sticky top-0 z-10 flex h-14 items-center gap-2 border-b px-4'>
      <MobileNav permissions={user.permissions} />
      <div className='md:hidden'>
        <BrandLink />
      </div>
      <div className='ml-auto'>
        <AccountMenu user={user} storeName={storeName} />
      </div>
    </header>
  );
}
