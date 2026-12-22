import { cn } from '@kiranamart/ui-web';
import { Store } from 'lucide-react';

/** Header + one centred column, around every registration and status page (VND-W3). */
export function RegistrationFrame({
  header,
  width = 'max-w-3xl',
  children
}: {
  /** Right side of the header: saved time, mobile number, Exit. */
  header?: React.ReactNode;
  width?: string;
  children: React.ReactNode;
}) {
  return (
    <div className='flex min-h-dvh flex-col'>
      <header className='flex min-h-14 items-center justify-between gap-4 border-b px-4 py-2 md:px-10'>
        <span className='text-primary flex items-center gap-2 font-extrabold tracking-tight'>
          <Store aria-hidden='true' className='size-5' />
          KiranaMart Vendor
        </span>
        <div className='text-muted-foreground flex items-center gap-4 text-sm'>{header}</div>
      </header>
      <main
        id='main'
        className={cn('mx-auto flex w-full flex-1 flex-col gap-5 px-4 py-6 md:py-8', width)}
      >
        {children}
      </main>
    </div>
  );
}
