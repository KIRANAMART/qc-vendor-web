import { Button } from '@kiranamart/ui-web';
import { X } from 'lucide-react';

/** The list shows one product only, e.g. after "Change price" in Products. */
export function OneProductChip({ name, onAll }: { name: string; onAll: () => void }) {
  return (
    <span className='border-primary bg-primary/10 flex max-w-full items-center gap-1 self-start rounded-full border py-0.5 pr-1 pl-3 text-sm'>
      <span className='truncate font-medium'>{name}</span>
      <Button variant='ghost' size='icon' aria-label='Show all products' onClick={onAll}>
        <X aria-hidden='true' />
      </Button>
    </span>
  );
}
