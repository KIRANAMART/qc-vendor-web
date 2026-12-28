import { Breadcrumbs } from '@/components/breadcrumbs';
import { PageHeader } from '@/components/page-header';
import { atLocation, STOCK_FILES_PATH, STOCK_PATH } from '../../shared/lib/paths';

/** Title of the stock file pages with the way back. */
export function FilesHeader({
  title = 'Change stock with a file',
  here,
  locationId
}: {
  title?: string;
  /** The page below "Stock files"; left out on the list itself. */
  here?: string;
  locationId?: string;
}) {
  return (
    <PageHeader
      title={title}
      breadcrumbs={
        <Breadcrumbs
          items={[
            { label: 'Inventory', href: atLocation(STOCK_PATH, locationId) },
            ...(here
              ? [
                  { label: 'Stock files', href: atLocation(STOCK_FILES_PATH, locationId) },
                  { label: here }
                ]
              : [{ label: 'Stock files' }])
          ]}
        />
      }
    />
  );
}
