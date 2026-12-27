'use client';

import { cn } from '@kiranamart/ui-web';
import { Package } from 'lucide-react';
import { useState } from 'react';

const SIZES = {
  sm: 'size-10',
  md: 'size-12',
  lg: 'size-20 sm:size-24',
  full: 'size-full border-0'
};

/** Square picture next to a name, so it has no text of its own unless `alt` is given. */
export function ProductPicture({
  src,
  alt = '',
  size = 'sm'
}: {
  src?: string | null;
  alt?: string;
  size?: keyof typeof SIZES;
}) {
  // Links to private photos end after a while.
  const [broken, setBroken] = useState<string | null>(null);
  return (
    <span
      className={cn(
        'bg-muted text-muted-foreground flex shrink-0 items-center justify-center overflow-hidden rounded-lg border',
        SIZES[size]
      )}
    >
      {src && src !== broken ? (
        // oxlint-disable-next-line nextjs/no-img-element -- ready-made sizes, and signed links that change
        <img
          src={src}
          alt={alt}
          loading='lazy'
          className='size-full object-cover'
          onError={() => setBroken(src)}
        />
      ) : (
        <Package aria-hidden='true' className='size-1/2' />
      )}
    </span>
  );
}
