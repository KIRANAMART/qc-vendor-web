'use client';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@kiranamart/ui-web';
import { LocationStatusBadge } from '@/features/locations/components/location-status-badge';
import { statusText } from '@/features/locations/lib/status';
import type { OwnLocation } from '@/features/locations/types';

/** Which location the list is about. Not shown with only one. */
export function LocationBar({
  locations,
  picked,
  onPick
}: {
  locations: OwnLocation[];
  picked: OwnLocation;
  onPick: (id: string) => void;
}) {
  const items = locations.map(({ id, name }) => ({ value: id, label: name }));
  return (
    <div className='flex flex-col gap-2 text-sm md:flex-row md:items-center md:gap-3'>
      <span id='location-label' className='hidden font-medium md:block'>
        Location
      </span>
      <Select items={items} value={picked.id} onValueChange={(id) => onPick(String(id))}>
        <SelectTrigger
          aria-label='Location'
          className='w-full min-w-0 data-[size=default]:h-10 md:w-64'
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map(({ value, label }) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {picked.status && (
        <span className='flex items-center gap-2'>
          <LocationStatusBadge status={picked.status} />
          <span className='text-muted-foreground'>{statusText(picked)}</span>
        </span>
      )}
    </div>
  );
}
