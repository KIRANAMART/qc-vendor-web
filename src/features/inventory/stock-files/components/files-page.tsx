'use client';

import { useStockPlace } from '../../shared/hooks/use-stock-place';
import { DownloadPanel } from './download-panel';
import { FileList } from './file-list';
import { FileSteps } from './file-steps';
import { FilesGate } from './files-gate';
import { FilesHeader } from './files-header';

/** /inventory/files (INV-W3.2). */
export function FilesPage({
  canManage,
  canAddLocation
}: {
  canManage: boolean;
  canAddLocation: boolean;
}) {
  const place = useStockPlace();
  const { url, locations, picked } = place;
  return (
    <>
      <FilesHeader locationId={place.dark ? undefined : picked?.id} />
      <FilesGate place={place} canAddLocation={canAddLocation}>
        {(location) => (
          <>
            {canManage && (
              <FileSteps
                downloadHref={url.hrefWith({ ...url.keepPage, panel: 'download' })}
                locationId={location.id}
              />
            )}
            <FileList url={url} />
            {url.get('panel') === 'download' && (
              <DownloadPanel
                locations={locations}
                start={location}
                onClose={() => url.replace({ ...url.keepPage, panel: null })}
              />
            )}
          </>
        )}
      </FilesGate>
    </>
  );
}
