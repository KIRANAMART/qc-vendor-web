import { Skeleton } from '@kiranamart/ui-web';

export function RequestFormSkeleton() {
  return (
    <div role='status' aria-label='Loading the form' className='flex flex-col gap-8'>
      <div className='flex gap-4'>
        <Skeleton className='size-32' />
        <Skeleton className='size-32' />
      </div>
      <div className='grid gap-4 md:grid-cols-2'>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} className='h-14 w-full' />
        ))}
      </div>
    </div>
  );
}
