import { Skeleton } from '@kiranamart/ui-web';

const CARDS = [3, 6, 3, 3];

export function ProfileSkeleton() {
  return (
    <div role='status' aria-label='Loading your profile' className='grid gap-4 lg:grid-cols-2'>
      {CARDS.map((lines, i) => (
        // eslint-disable-next-line react/no-array-index-key -- fixed list
        <div key={i} className='flex flex-col gap-4 rounded-xl border p-4'>
          <Skeleton className='h-4 w-28' />
          {Array.from({ length: lines }, (_, line) => (
            <Skeleton key={line} className='h-4 w-full max-w-56' />
          ))}
        </div>
      ))}
    </div>
  );
}
