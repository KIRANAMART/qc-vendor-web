'use client';

import { Button } from '@kiranamart/ui-web';
import { useRouter } from 'next/navigation';
import { startTransition } from 'react';

// A page that could not be made: the backend is down, or answers "too many calls" for a moment.
// The session is still there, so trying again is enough.
export default function PageFailed({ reset }: { error: Error; reset: () => void }) {
  const router = useRouter();
  return (
    <main
      id='main'
      className='flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center'
    >
      <h1 className='text-2xl font-bold tracking-tight'>This page didn&apos;t load</h1>
      <p className='text-muted-foreground max-w-md'>
        You are still signed in. Wait a moment and try again.
      </p>
      <Button
        size='lg'
        onClick={() =>
          startTransition(() => {
            router.refresh();
            reset();
          })
        }
      >
        Try again
      </Button>
    </main>
  );
}
