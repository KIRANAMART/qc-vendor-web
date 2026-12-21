import { AppSidebar } from '@/components/shell/app-sidebar';
import { TopBar } from '@/components/shell/top-bar';
import { requireVendorUser } from '@/lib/auth/session';
import { storeNameFor } from '@/lib/auth/store-name';

// Shell for every vendor page: sidebar (desktop) or menu sheet (mobile) + top bar.
// Signed-out visitors never get here (proxy.ts); this checks the token with the backend once more
// and gives the shell the user's permissions (menu items they can't open are hidden).
export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const user = await requireVendorUser();
  return (
    <div className='flex min-h-dvh'>
      <AppSidebar permissions={user.permissions} />
      <div className='flex min-w-0 flex-1 flex-col'>
        <TopBar user={user} storeName={storeNameFor(user.vendorId)} />
        <main id='main' className='flex flex-1 flex-col gap-6 p-4 md:p-8'>
          {children}
        </main>
      </div>
    </div>
  );
}
