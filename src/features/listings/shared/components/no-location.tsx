import { buttonVariants } from '@kiranamart/ui-web';
import Link from 'next/link';
import { NEW_LOCATION_PATH } from '@/features/locations/lib/paths';
import { NothingHere } from './nothing-here';

/** Only the owner adds locations, so a manager gets no button. */
export function NoLocation({ canAddLocation }: { canAddLocation: boolean }) {
  return (
    <NothingHere
      title='Add a shop location first'
      action={
        canAddLocation && (
          <Link href={NEW_LOCATION_PATH} className={buttonVariants({ size: 'lg' })}>
            Add location
          </Link>
        )
      }
    >
      {canAddLocation
        ? 'Products are sold from a location. Add your address, then come back here to pick your products.'
        : 'Products are sold from a location. The owner has to add one first.'}
    </NothingHere>
  );
}
