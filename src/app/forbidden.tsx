import { buttonVariants } from '@kiranamart/ui-web';
import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'No access' };

// 403 for a portal page the user's role can't open (e.g. a packer opening /staff). The menu
// already hides these pages; this is for typed or old links.
export default function Forbidden() {
  return (
    <main
      id='main'
      className='flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center'
    >
      <p className='text-primary text-sm font-semibold'>403</p>
      <h1 className='text-2xl font-bold tracking-tight'>You don&apos;t have access to this page</h1>
      <p className='text-muted-foreground max-w-md'>
        Your role can&apos;t open it. Ask your store owner if you need it.
      </p>
      <Link href='/' className={buttonVariants()}>
        Go to overview
      </Link>
    </main>
  );
}
