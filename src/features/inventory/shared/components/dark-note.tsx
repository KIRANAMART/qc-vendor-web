import type { ReactNode } from 'react';

/** For vendors whose goods are in our dark stores: they can look, our team counts. */
export function DarkNote({ children }: { children?: ReactNode }) {
  return (
    <p className='text-muted-foreground max-w-2xl text-sm'>
      Your goods are in our dark stores. Our team counts them, so you can&apos;t change the numbers
      here. {children ?? 'A number looks wrong, or you want to send more? Call partner support.'}
    </p>
  );
}
