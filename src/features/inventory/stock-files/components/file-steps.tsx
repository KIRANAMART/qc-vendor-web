import { buttonVariants, cn } from '@kiranamart/ui-web';
import Link from 'next/link';
import { TitledCard } from '@/components/titled-card';
import { atLocation, NEW_STOCK_FILE_PATH } from '../../shared/lib/paths';

/** Download, change it in Excel, upload. */
export function FileSteps({
  downloadHref,
  locationId
}: {
  downloadHref: string;
  locationId: string;
}) {
  return (
    <div className='grid gap-4 md:grid-cols-2'>
      <TitledCard title='1. Download your list'>
        <div className='flex flex-col items-start gap-3 text-sm'>
          <p className='text-muted-foreground'>
            Your products at one location, with today&apos;s stock. Type the new numbers in Excel or
            Google Sheets.
          </p>
          <Link
            href={downloadHref}
            scroll={false}
            className={cn(buttonVariants({ variant: 'outline', size: 'lg' }))}
          >
            Download list
          </Link>
        </div>
      </TitledCard>
      <TitledCard title='2. Upload the file'>
        <div className='flex flex-col items-start gap-3 text-sm'>
          <p className='text-muted-foreground'>
            You see every change and every problem before anything is saved.
          </p>
          <Link
            href={atLocation(NEW_STOCK_FILE_PATH, locationId)}
            className={buttonVariants({ size: 'lg' })}
          >
            Upload a file
          </Link>
        </div>
      </TitledCard>
    </div>
  );
}
