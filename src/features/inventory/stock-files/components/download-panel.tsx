'use client';

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  toast
} from '@kiranamart/ui-web';
import { useState } from 'react';
import { FormAlert } from '@/features/auth/components/form-alert';
import { CategoryFilter } from '@/features/listings/shared/components/category-filter';
import { plural } from '@/features/listings/shared/lib/names';
import type { OwnLocation } from '@/features/locations/types';
import { failureText } from '@/lib/api/failure-text';
import { PanelFooter } from '../../shared/components/panel-footer';
import { PlaceSelect } from '../../shared/components/place-select';
import { RadioRow } from '../../shared/components/radio-row';
import { useDownloadSize, type DownloadChoice } from '../api/use-download-size';
import { useDownloadStock } from '../api/use-download-stock';

type Only = NonNullable<DownloadChoice['only']> | 'all';

const ONLY: { value: Only; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'low', label: 'Low or out of stock' },
  { value: 'not_counted', label: 'Not counted yet' }
];

/** ?panel=download: which products of one location go into the file. */
export function DownloadPanel({
  locations,
  start,
  onClose
}: {
  locations: OwnLocation[];
  start: OwnLocation;
  onClose: () => void;
}) {
  const [locationId, setLocationId] = useState(start.id);
  const [category, setCategory] = useState('');
  const [only, setOnly] = useState<Only>('all');
  const query: DownloadChoice = {
    location_id: locationId,
    ...(category && { category_id: category }),
    ...(only !== 'all' && { only })
  };
  const size = useDownloadSize(query);
  const download = useDownloadStock();
  const location = locations.find(({ id }) => id === locationId)?.name ?? start.name;
  const failure = download.error ?? size.error;

  const submit = async () => {
    try {
      await download.mutateAsync({ query, location });
      toast.success('Your list is downloaded');
      onClose();
    } catch {
      // Shown in the panel.
    }
  };
  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent className='gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md'>
        <SheetHeader>
          <SheetTitle>Download list</SheetTitle>
          <SheetDescription>One file is for one location.</SheetDescription>
        </SheetHeader>
        <form
          aria-label='Download list'
          className='flex min-h-0 flex-1 flex-col'
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <div className='flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 pb-4 text-sm'>
            {failure && <FormAlert>{failureText('download your list', failure)}</FormAlert>}
            <PlaceSelect
              locations={locations}
              value={locationId}
              disabled={locations.length === 1}
              onPick={setLocationId}
            />
            <CategoryFilter value={category} onChange={setCategory} />
            <fieldset className='flex flex-col gap-2'>
              <legend className='mb-2 font-medium'>Products</legend>
              {ONLY.map(({ value, label }) => (
                <RadioRow
                  key={value}
                  name='only'
                  label={label}
                  checked={only === value}
                  onPick={() => setOnly(value)}
                />
              ))}
            </fieldset>
            {size.data &&
              (size.data.rows > 0 ? (
                <p role='status' className='bg-muted rounded-lg border px-3 py-2'>
                  <strong>{plural(size.data.rows, 'row')}</strong>
                  <br />
                  <span className='text-muted-foreground text-xs'>
                    Products stopped by us are left out
                  </span>
                </p>
              ) : (
                <FormAlert tone='warning'>
                  <strong>Nothing to download.</strong> You have no such products here.
                </FormAlert>
              ))}
          </div>
          <PanelFooter
            label='Download CSV'
            pendingLabel='Downloading…'
            pending={download.isPending}
            disabled={!size.data || size.data.rows === 0 || size.isPlaceholderData}
            onCancel={onClose}
          />
        </form>
      </SheetContent>
    </Sheet>
  );
}
