import { cn } from '@kiranamart/ui-web';
import type { FoundPlace } from '../types';

export function PlaceOption({
  id,
  place,
  selected,
  onPick
}: {
  id: string;
  place: FoundPlace;
  selected: boolean;
  onPick: () => void;
}) {
  return (
    <div
      id={id}
      role='option'
      tabIndex={-1}
      aria-selected={selected}
      className={cn(
        'flex cursor-pointer flex-col rounded-md px-2 py-1.5 text-sm',
        selected ? 'bg-primary/10' : 'hover:bg-muted'
      )}
      // Before the input loses focus and closes the list.
      onPointerDown={(event) => event.preventDefault()}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onPick}
      onKeyDown={(event) => event.key === 'Enter' && onPick()}
    >
      <span className='font-medium'>{place.street}</span>
      <span className='text-muted-foreground'>
        {[place.area, [place.city, place.pincode].filter(Boolean).join(' ')]
          .filter(Boolean)
          .join(', ')}
      </span>
    </div>
  );
}
