'use client';

import { Button } from '@kiranamart/ui-web';
import { useRouter } from 'next/navigation';
import { LOCATIONS_MAP_PATH, LOCATIONS_PATH } from '../lib/paths';

export type LocationsView = 'list' | 'map';

const VIEWS = [
  { view: 'list', label: 'List', path: LOCATIONS_PATH },
  { view: 'map', label: 'Map', path: LOCATIONS_MAP_PATH }
] as const;

export function ViewToggle({ current }: { current: LocationsView }) {
  const router = useRouter();
  return (
    <div role='group' aria-label='View' className='flex w-full gap-1 sm:w-44'>
      {VIEWS.map(({ view, label, path }) => (
        <Button
          key={view}
          variant={view === current ? 'default' : 'outline'}
          size='lg'
          aria-pressed={view === current}
          className='flex-1'
          onClick={() => router.replace(path, { scroll: false })}
        >
          {label}
        </Button>
      ))}
    </div>
  );
}
