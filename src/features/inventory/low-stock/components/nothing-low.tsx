'use client';

import { Button } from '@kiranamart/ui-web';
import { NothingHere } from '@/features/listings/shared/components/nothing-here';
import { useStockList } from '../../stock/api/use-stock-list';

/** The good case; or nobody has set a level yet, so nothing can be low. */
export function NothingLow({
  withoutLevel,
  locationId,
  onSetLevels
}: {
  withoutLevel: number;
  locationId?: string;
  onSetLevels?: () => void;
}) {
  const { data } = useStockList({
    ...(locationId && { location_id: locationId }),
    status: 'no_level'
  });
  if (data && withoutLevel > 0 && data.meta.total === data.meta.status_counts.all) {
    return (
      <NothingHere
        title='No low stock levels yet'
        action={
          onSetLevels && (
            <Button size='lg' onClick={onSetLevels}>
              Set levels
            </Button>
          )
        }
      >
        Set a level for each product. When the stock falls to it, the product shows here.
      </NothingHere>
    );
  }
  return (
    <NothingHere title='Nothing is running low'>
      Every product with a level has enough pieces.
    </NothingHere>
  );
}
