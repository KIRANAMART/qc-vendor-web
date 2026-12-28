'use client';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@kiranamart/ui-web';
import type { OwnLocation } from '@/features/locations/types';

export const ALL_PLACES = 'all';

/** One location, or one list for all shops of an owner. */
export function PlaceSelect({
  locations,
  value,
  withAll = false,
  disabled,
  onPick
}: {
  locations: OwnLocation[];
  value: string;
  /** "All my locations" is a choice, too. */
  withAll?: boolean;
  disabled?: boolean;
  onPick: (id: string) => void;
}) {
  const items = [
    ...(withAll ? [{ value: ALL_PLACES, label: 'All my locations' }] : []),
    ...locations.map(({ id, name }) => ({ value: id, label: name }))
  ];
  return (
    <div className='flex flex-col gap-2 text-sm md:flex-row md:items-center md:gap-3'>
      <span aria-hidden='true' className='hidden font-medium md:block'>
        Location
      </span>
      <Select
        items={items}
        value={value}
        disabled={disabled}
        onValueChange={(id) => onPick(String(id))}
      >
        <SelectTrigger
          aria-label='Location'
          className='w-full min-w-0 data-[size=default]:h-10 md:w-64'
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
