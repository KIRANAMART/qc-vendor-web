import { buttonVariants, cn } from '@kiranamart/ui-web';
import Link from 'next/link';
import { atLocation, LOW_STOCK_PATH, STOCK_FILES_PATH } from '../../shared/lib/paths';

/** Next to the title. The location comes along. */
export function StockLinks({
  locationId,
  lowStock,
  withFile
}: {
  locationId?: string;
  /** How many products are on that page now. */
  lowStock?: number;
  withFile: boolean;
}) {
  const style = cn(
    buttonVariants({
      variant: 'outline',
      size: 'lg',
      className: 'flex-1 sm:flex-none'
    })
  );
  return (
    <div className='flex flex-wrap gap-2'>
      <Link href={atLocation(LOW_STOCK_PATH, locationId)} className={style}>
        Low stock{lowStock ? ` (${lowStock})` : ''}
      </Link>
      {withFile && (
        <Link href={atLocation(STOCK_FILES_PATH, locationId)} className={style}>
          Change many with a file
        </Link>
      )}
    </div>
  );
}
