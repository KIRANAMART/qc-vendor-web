import { Skeleton } from '@kiranamart/ui-web';
import { RegistrationFrame } from './registration-frame';

/** Until the saved application is there, so an old step or status never flashes. */
export function LoadingFrame() {
  return (
    <RegistrationFrame header={<Skeleton className='h-4 w-28' />}>
      <div role='status' aria-label='Loading your application' className='flex flex-col gap-5'>
        <Skeleton className='h-8 w-full' />
        <Skeleton className='h-7 w-52' />
        <div className='grid gap-5 md:grid-cols-2'>
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className='flex flex-col gap-2'>
              <Skeleton className='h-4 w-24' />
              <Skeleton className='h-9 w-full' />
            </div>
          ))}
        </div>
      </div>
    </RegistrationFrame>
  );
}
