import { Skeleton } from '@kiranamart/ui-web';

export function LocationsSkeleton() {
  return (
    <div role='status' aria-label='Loading your locations' className='flex flex-col gap-3'>
      {[0, 1, 2].map((i) => (
        <div key={i} className='flex flex-col gap-3 rounded-xl border p-4'>
          <Skeleton className='h-4 w-40' />
          <Skeleton className='h-3 w-56' />
          <Skeleton className='h-5 w-20' />
        </div>
      ))}
    </div>
  );
}
