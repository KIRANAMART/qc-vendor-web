'use client';

import { useStockPlace } from '../../shared/hooks/use-stock-place';
import { FilesGate } from './files-gate';
import { FilesHeader } from './files-header';
import { NewFile } from './new-file';

/** /inventory/files/new */
export function NewFilePage({ canAddLocation }: { canAddLocation: boolean }) {
  const place = useStockPlace();
  return (
    <>
      <FilesHeader
        title='Upload a file'
        here='New file'
        locationId={place.dark ? undefined : place.picked?.id}
      />
      <FilesGate place={place} canAddLocation={canAddLocation}>
        {(location) => (
          <NewFile locations={place.locations} location={location} onPick={place.pick} />
        )}
      </FilesGate>
    </>
  );
}
