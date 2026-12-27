import type { ReactNode } from 'react';
import { ProductPicture } from '../../shared/components/product-picture';

export function CheckRowCard({
  title,
  text,
  picture,
  children
}: {
  title: string;
  text: string;
  picture?: string | null;
  /** Right end: what can be done with it. */
  children: ReactNode;
}) {
  return (
    <div className='flex items-center gap-3 rounded-xl border p-3 text-sm'>
      <ProductPicture src={picture} size='md' />
      <span className='flex min-w-0 flex-1 flex-col'>
        <strong>{title}</strong>
        <span className='text-muted-foreground text-xs'>{text}</span>
      </span>
      {children}
    </div>
  );
}
