import { cn } from '@kiranamart/ui-web';
import { licenceEnd } from '../lib/licence';
import type { Licence } from '../types';

/** Number and last day of a licence. */
export function LicenceValue({ licence }: { licence: Licence }) {
  const { status } = licence;
  return (
    <>
      {licence.number}
      <br />
      <span
        className={cn(
          (status === 'ending' || status === 'ended') && 'font-semibold',
          status === 'ended' && 'text-destructive'
        )}
      >
        {licenceEnd(licence)}
      </span>
    </>
  );
}
