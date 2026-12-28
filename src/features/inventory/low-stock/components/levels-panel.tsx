'use client';

import {
  Input,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle
} from '@kiranamart/ui-web';
import { useState } from 'react';
import { DiscardDialog } from '@/components/discard-dialog';
import { LoadFailed } from '@/components/load-failed';
import { FormAlert } from '@/features/auth/components/form-alert';
import { ListSkeleton } from '@/features/listings/shared/components/list-skeleton';
import { Pager } from '@/features/listings/shared/components/pager';
import { ProductPicture } from '@/features/listings/shared/components/product-picture';
import { SearchBox } from '@/features/listings/shared/components/search-box';
import { plural } from '@/features/listings/shared/lib/names';
import { failureText } from '@/lib/api/failure-text';
import { PanelFooter } from '../../shared/components/panel-footer';
import { itemName, pieces } from '../../shared/lib/names';
import { useStockList } from '../../stock/api/use-stock-list';
import type { StockItem } from '../../types';
import { useLevelEdits } from '../hooks/use-level-edits';

/** ?levels=1: the fast way at the start, for all products without a level. */
export function LevelsPanel({
  locationId,
  placeOf,
  onClose
}: {
  locationId?: string;
  placeOf?: (item: StockItem) => string | undefined;
  onClose: () => void;
}) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [asking, setAsking] = useState(false);
  const edits = useLevelEdits(onClose);
  const { data, error, refetch } = useStockList({
    ...(locationId && { location_id: locationId }),
    ...(search && { search }),
    ...(page > 1 && { page }),
    status: 'no_level'
  });
  const close = () => (edits.dirty ? setAsking(true) : onClose());
  return (
    <>
      <Sheet open onOpenChange={(open) => !open && !edits.pending && close()}>
        <SheetContent className='gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md'>
          <SheetHeader>
            <SheetTitle>Set low stock levels</SheetTitle>
            <SheetDescription>
              Type a level for the products you want to watch. Empty ones stay without a warning.
            </SheetDescription>
          </SheetHeader>
          <form
            noValidate
            aria-label='Set low stock levels'
            className='flex min-h-0 flex-1 flex-col'
            onSubmit={(event) => {
              event.preventDefault();
              void edits.submit();
            }}
          >
            <div className='flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4 text-sm'>
              {/* As high as its text: the list below scrolls. */}
              <div className='flex shrink-0'>
                <SearchBox
                  label='Search name, size or barcode'
                  value={search}
                  onSearch={(text) => {
                    setSearch(text);
                    setPage(1);
                  }}
                />
              </div>
              {edits.error && (
                <FormAlert>
                  <strong>The levels were not saved.</strong>{' '}
                  {failureText('save them', edits.error)}
                </FormAlert>
              )}
              {!data && error && (
                <LoadFailed what='your products' error={error} onRetry={() => void refetch()} />
              )}
              {!data && !error && <ListSkeleton label='Loading your products' />}
              {data?.data.length === 0 && (
                <p>{search ? 'No products match.' : 'Every product has a level.'}</p>
              )}
              {data && data.data.length > 0 && (
                <>
                  <ul aria-label='Products without a level' className='flex flex-col divide-y'>
                    {data.data.map((item) => (
                      <LevelRow
                        key={item.listing_id}
                        item={item}
                        place={placeOf?.(item)}
                        text={edits.textOf(item.listing_id)}
                        problem={edits.problemOf(item.listing_id)}
                        disabled={edits.pending}
                        onChange={(text) => edits.type(item.listing_id, text)}
                      />
                    ))}
                  </ul>
                  <Pager meta={data.meta} noun='product' onPage={setPage} />
                </>
              )}
            </div>
            <PanelFooter
              label={edits.count > 0 ? `Save ${plural(edits.count, 'level')}` : 'Save levels'}
              pending={edits.pending}
              disabled={edits.count === 0 || edits.wrong > 0}
              onCancel={close}
            />
          </form>
        </SheetContent>
      </Sheet>
      <DiscardDialog
        open={asking}
        onOpenChange={setAsking}
        onDiscard={onClose}
        description='The levels you typed will be lost.'
      />
    </>
  );
}

function LevelRow({
  item,
  place,
  text,
  problem,
  disabled,
  onChange
}: {
  item: StockItem;
  place?: string;
  text: string;
  problem?: string;
  disabled: boolean;
  onChange: (text: string) => void;
}) {
  const errorId = `level-${item.listing_id}`;
  const { on_hand: onHand } = item;
  return (
    <li className='flex flex-col gap-1 py-3'>
      <span className='flex items-center gap-3'>
        <ProductPicture src={item.image?.thumb} />
        <span className='flex min-w-0 flex-1 flex-col'>
          <span className='font-semibold'>{itemName(item)}</span>
          <span className='text-muted-foreground text-xs'>
            {[place, onHand === null ? 'Not counted yet' : `${pieces(onHand)} on the shelf`]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </span>
        <Input
          inputMode='numeric'
          autoComplete='off'
          maxLength={6}
          placeholder='Level'
          aria-label={`Low at: ${itemName(item)}`}
          aria-invalid={problem !== undefined || undefined}
          aria-describedby={problem ? errorId : undefined}
          className='h-11 w-20 shrink-0 tabular-nums md:h-10'
          disabled={disabled}
          value={text}
          onChange={(event) => onChange(event.target.value)}
        />
      </span>
      {problem && (
        <span id={errorId} role='alert' className='text-destructive text-right text-xs font-medium'>
          {problem}
        </span>
      )}
    </li>
  );
}
