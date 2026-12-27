import { Skeleton } from '@kiranamart/ui-web';

export function ListSkeleton({ label }: { label: string }) {
  return (
    <div role='status' aria-label={label} className='flex flex-col divide-y rounded-xl border'>
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className='flex items-center gap-3 p-3'>
          <Skeleton className='size-10' />
          <div className='flex flex-1 flex-col gap-2'>
            <Skeleton className='h-4 w-40' />
            <Skeleton className='h-3 w-24' />
          </div>
          <Skeleton className='h-6 w-16' />
        </div>
      ))}
    </div>
  );
}
