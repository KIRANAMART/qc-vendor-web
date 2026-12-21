import { Store } from 'lucide-react';

// Sign-in screens (IAM-W6.1): illustration panel on the left from 768 px, the form on the right.
// Below 768 the panel is hidden: logo on top, form and buttons full width.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className='grid min-h-dvh md:grid-cols-2'>
      <aside className='bg-primary text-primary-foreground hidden flex-col justify-between p-10 md:flex'>
        <span className='text-xl font-extrabold tracking-tight'>KiranaMart Vendor</span>
        <div className='flex flex-col gap-4'>
          <Store aria-hidden='true' className='size-16 opacity-90' />
          <p className='max-w-sm text-2xl font-semibold leading-snug'>
            Manage your store&apos;s orders and stock on KiranaMart.
          </p>
        </div>
        <span className='text-sm opacity-80'>For store owners and their staff.</span>
      </aside>
      <main id='main' className='flex flex-col items-center justify-center px-4 py-8 sm:px-8'>
        <div className='flex w-full max-w-[400px] flex-col gap-6'>
          <span className='text-primary text-lg font-extrabold tracking-tight md:hidden'>
            KiranaMart Vendor
          </span>
          {children}
        </div>
      </main>
    </div>
  );
}
