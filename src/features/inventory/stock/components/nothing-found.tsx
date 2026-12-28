import { Button } from '@kiranamart/ui-web';
import { NothingHere } from '@/features/listings/shared/components/nothing-here';
import type { UrlState } from '@/features/listings/shared/hooks/use-url-state';
import type { StockTab } from './stock-tabs';

const EMPTY: Record<StockTab, [title: string, text: string]> = {
  all: ['No products here', 'Products show up here as soon as you sell them.'],
  low: ['Nothing is low', 'Every product with a level has enough pieces.'],
  out: ['Nothing is out of stock', 'Every counted product has pieces to sell.'],
  not_counted: ['Every product is counted', 'New products show up here until you count them.']
};

/** No rows: because of the search, or because the tab is empty. */
export function NothingFound({ url, tab }: { url: UrlState; tab: StockTab }) {
  if (url.get('q') || url.get('category')) {
    return (
      <NothingHere
        title='No products match'
        action={
          <Button
            variant='outline'
            size='lg'
            onClick={() => url.replace({ q: null, category: null })}
          >
            Clear filters
          </Button>
        }
      >
        Try another name or clear the filters.
      </NothingHere>
    );
  }
  const [title, text] = EMPTY[tab];
  return <NothingHere title={title}>{text}</NothingHere>;
}
