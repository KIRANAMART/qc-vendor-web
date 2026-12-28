import { CategoryFilter } from '@/features/listings/shared/components/category-filter';
import { SearchBox } from '@/features/listings/shared/components/search-box';
import type { UrlState } from '@/features/listings/shared/hooks/use-url-state';

export function StockFilters({ url }: { url: UrlState }) {
  return (
    <div className='flex flex-col gap-2 md:flex-row'>
      <SearchBox
        label='Search name, size or barcode'
        value={url.get('q')}
        onSearch={(q) => url.replace({ q })}
      />
      <CategoryFilter
        value={url.get('category')}
        onChange={(category) => url.replace({ category })}
      />
    </div>
  );
}
