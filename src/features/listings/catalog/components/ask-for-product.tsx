import { buttonVariants, cn } from '@kiranamart/ui-web';
import Link from 'next/link';
import { NEW_REQUEST_PATH } from '../../shared/lib/paths';

/** Under the catalog: the way to a product we don't have. */
export function AskForProduct() {
  return (
    <div className='bg-muted flex flex-col gap-3 rounded-xl border p-4 text-sm md:flex-row md:items-center md:justify-between'>
      <p>
        <strong>Can&apos;t find a product?</strong> Send us its details and photos and we add it to
        the catalog.
      </p>
      <Link
        href={NEW_REQUEST_PATH}
        className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'bg-background')}
      >
        Request a new product
      </Link>
    </div>
  );
}
