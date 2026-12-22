import { Skeleton } from '@kiranamart/ui-web';
import { LocationPageHeader } from './location-page-header';

export function FormSkeleton({ title = 'Location' }: { title?: string }) {
  return (
    <>
      <LocationPageHeader title={title} />
      <div role='status' aria-label='Loading' className='grid gap-6 lg:grid-cols-2'>
        <div className='flex flex-col gap-5'>
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className='h-14 w-full' />
          ))}
        </div>
        <Skeleton className='h-80 w-full md:h-93' />
      </div>
    </>
  );
}
