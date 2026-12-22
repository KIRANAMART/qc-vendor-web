import { Button } from '@kiranamart/ui-web';
import { Minus, Plus } from 'lucide-react';

export function ZoomButtons({ onZoom }: { onZoom: (direction: 'in' | 'out') => void }) {
  return (
    <div className='absolute top-1/2 right-2 flex -translate-y-1/2 flex-col gap-1'>
      <Button
        type='button'
        variant='outline'
        size='icon-lg'
        aria-label='Zoom in'
        onClick={() => onZoom('in')}
      >
        <Plus aria-hidden='true' />
      </Button>
      <Button
        type='button'
        variant='outline'
        size='icon-lg'
        aria-label='Zoom out'
        onClick={() => onZoom('out')}
      >
        <Minus aria-hidden='true' />
      </Button>
    </div>
  );
}
