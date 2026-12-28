'use client';

import {
  Button,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  Skeleton,
  buttonVariants,
  toast
} from '@kiranamart/ui-web';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LoadFailed } from '@/components/load-failed';
import { useLocationList } from '@/features/locations/api/use-location-list';
import { useOwnProfile } from '@/features/profile/api/use-own-profile';
import { NO_PRICE_PATH } from '@/features/pricing/lib/paths';
import { ApiError } from '@/lib/api/api-error';
import type { UrlState } from '../../shared/hooks/use-url-state';
import { PRODUCTS_PATH } from '../../shared/lib/paths';
import { useCatalogProduct } from '../api/use-catalog-product';
import { AddForm } from './add-form';
import { ProductFacts } from './product-facts';

/** The panel is in the address (?add=, &details=1), so the Back button closes it one step at a time. */
export function AddPanel({ productId, url }: { productId: string; url: UrlState }) {
  const router = useRouter();
  const product = useCatalogProduct(productId);
  const profile = useOwnProfile();
  const locationList = useLocationList();
  const showsDetails = url.get('details') === '1';
  const { keepPage } = url;
  const close = () => url.replace({ add: null, details: null, ...keepPage });
  const all = [product, profile, locationList];
  const failed = all.find(({ error, data }) => error && !data);
  const notFound = product.error instanceof ApiError && product.error.status === 404;
  const locations = locationList.data?.data ?? [];
  const dark = profile.data?.delivery_mode === 'dark_store_stock';
  const ready = all.every(({ data }) => data !== undefined);

  return (
    <Sheet open onOpenChange={(open) => !open && close()}>
      <SheetContent className='gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md'>
        <SheetHeader>
          <SheetTitle>{showsDetails ? 'Product details' : 'Add to my products'}</SheetTitle>
          <SheetDescription className='sr-only'>
            Pick the sizes and locations you sell it at.
          </SheetDescription>
        </SheetHeader>
        {!ready && !failed && (
          <div role='status' aria-label='Loading the product' className='flex flex-col gap-4 p-4'>
            <Skeleton className='size-20' />
            <Skeleton className='h-4 w-48' />
            <Skeleton className='h-24 w-full' />
          </div>
        )}
        {failed && (
          <div className='p-4'>
            {notFound ? (
              <p>This product is not in the catalog any more, or you can&apos;t sell it.</p>
            ) : (
              <LoadFailed
                what='this product'
                error={failed.error}
                onRetry={() => void failed.refetch()}
              />
            )}
          </div>
        )}
        {ready && product.data && showsDetails && (
          <>
            <div className='flex-1 overflow-y-auto px-4 pb-4'>
              <h3 className='mb-3 text-base font-semibold'>{product.data.product.name}</h3>
              <ProductFacts details={product.data} />
            </div>
            <SheetFooter className='border-t'>
              <Button
                variant='outline'
                size='lg'
                className='h-11'
                onClick={() => url.replace({ details: null, ...keepPage })}
              >
                Back to sizes
              </Button>
            </SheetFooter>
          </>
        )}
        {ready && product.data && !dark && locations.length === 0 && (
          <div className='flex flex-col items-start gap-3 p-4'>
            <p>Products are sold from a location, and you have none yet.</p>
            <Link href={PRODUCTS_PATH} className={buttonVariants({ size: 'lg' })}>
              Go to my products
            </Link>
          </div>
        )}
        {ready && product.data && (dark || locations.length > 0) && (
          // Stays while the details are open, so the ticks are kept.
          <div className={showsDetails ? 'hidden' : 'flex min-h-0 flex-1 flex-col'}>
            <AddForm
              product={product.data.product}
              locations={locations}
              dark={dark}
              onDetails={() => url.push({ details: '1', ...keepPage })}
              onClose={close}
              onAdded={(message) => {
                close();
                toast.success(message, {
                  action: {
                    label: 'Set prices',
                    onClick: () => router.push(NO_PRICE_PATH)
                  }
                });
              }}
            />
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
