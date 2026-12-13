import { AppSidebar } from '@/components/shell/app-sidebar';
import { TopBar } from '@/components/shell/top-bar';

// Shell for every vendor page: sidebar (desktop) or menu sheet (mobile) + top bar.
// Vendor login protects this group later (vendor auth ticket), like the admin dashboard layout.
export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className='flex min-h-dvh'>
      <AppSidebar />
      <div className='flex min-w-0 flex-1 flex-col'>
        <TopBar />
        <main id='main' className='flex flex-1 flex-col gap-6 p-4 md:p-8'>
          {children}
        </main>
      </div>
    </div>
  );
}
