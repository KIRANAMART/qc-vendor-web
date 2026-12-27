'use client';

import type { ReactNode } from 'react';
import { DetailList, type DetailRow } from '@/components/detail-list';
import { TitledCard } from '@/components/titled-card';
import { useLocationList } from '@/features/locations/api/use-location-list';
import { formatDateTime } from '@/lib/format';
import { ListingStatusBadge } from '../../my-products/components/listing-status-badge';
import { ProductPicture } from '../../shared/components/product-picture';
import { formatPaise } from '../../shared/lib/money';
import { andList, listingName } from '../../shared/lib/names';
import type { ProductRequest } from '../../types';
import { historyOf } from '../lib/history';
import { becameText } from '../lib/new-sizes';

const PHOTO_ALT = { front: 'Front of the pack', back: 'Back with the label', other: 'More' };

/** Everything that was sent, also after the answer: the product in the catalog may look different. */
export function RequestCardsGrid({ request }: { request: ProductRequest }) {
  const locations = useLocationList().data?.data ?? [];
  const placeOf = (id: string | null) => locations.find((location) => location.id === id)?.name;
  const { category, brand_name, sold_as, attributes, label, sizes, photos, listings } = request;
  const places = request.location_ids.flatMap((id) => placeOf(id) ?? []);
  const rows: DetailRow[] = [
    ['Brand', brand_name ?? 'No brand'],
    ['Category', category.path.join(' / ')],
    ['Sold as', sold_as === 'loose' ? 'Loose' : 'Packed'],
    ...attributes.map(({ name, display }): DetailRow => [name, display]),
    ...([
      ['Maker', label.maker],
      ['Care', label.care],
      ['FSSAI', label.fssai],
      ['Ingredients', label.ingredients]
    ].filter(([, value]) => value) as DetailRow[])
  ];
  return (
    <div className='grid items-start gap-4 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]'>
      {listings.length > 0 && (
        <div className='md:col-span-2'>
          <TitledCard title='In your products now'>
            <Rows>
              {listings.map((listing) => (
                <Row key={listing.id} end={<ListingStatusBadge status={listing.status} />}>
                  <span className='font-medium'>{listingName(listing)}</span>
                  {placeOf(listing.location_id) && (
                    <span className='text-muted-foreground text-xs'>
                      at {placeOf(listing.location_id)}
                    </span>
                  )}
                </Row>
              ))}
            </Rows>
          </TitledCard>
        </div>
      )}
      <TitledCard title='What you sent'>
        <div className='flex flex-col gap-4 text-sm'>
          <div className='flex flex-wrap gap-3'>
            {photos.map(({ id, url, kind }) => (
              <ProductPicture key={id} src={url} alt={PHOTO_ALT[kind]} size='lg' />
            ))}
          </div>
          <DetailList rows={rows} />
        </div>
      </TitledCard>
      <div className='flex min-w-0 flex-col gap-4'>
        <TitledCard title='Sizes'>
          <Rows>
            {sizes.map((size) => (
              <Row
                key={size.id}
                end={
                  <span className='text-muted-foreground text-xs'>
                    {size.barcode ?? (sold_as === 'loose' ? '' : 'No barcode')}
                  </span>
                }
              >
                <span>
                  <span className='font-medium'>{size.label}</span>,{' '}
                  {sold_as === 'loose' ? 'usual price' : 'MRP'} {formatPaise(size.mrp_paise)}
                </span>
                {request.decision === 'added_to_existing' && becameText(size) && (
                  <span className='text-muted-foreground text-xs'>{becameText(size)}</span>
                )}
              </Row>
            ))}
          </Rows>
        </TitledCard>
        {places.length > 0 && (
          <TitledCard title='Where you want to sell it'>
            <p className='text-sm'>{andList(places)}</p>
          </TitledCard>
        )}
        <TitledCard title='History'>
          <Rows>
            {historyOf(request).map(({ title, text, at }) => (
              <Row
                key={title}
                end={<span className='text-muted-foreground text-xs'>{formatDateTime(at)}</span>}
              >
                <span className='font-medium'>{title}</span>
                <span className='text-muted-foreground text-xs'>{text}</span>
              </Row>
            ))}
          </Rows>
        </TitledCard>
      </div>
    </div>
  );
}

const Rows = ({ children }: { children: ReactNode }) => (
  <ul className='divide-y text-sm'>{children}</ul>
);

const Row = ({ children, end }: { children: ReactNode; end: ReactNode }) => (
  <li className='flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0'>
    <span className='flex min-w-0 flex-col'>{children}</span>
    {end}
  </li>
);
