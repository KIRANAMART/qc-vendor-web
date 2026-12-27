'use client';

import { useBrands } from '../../shared/api/use-brands';
import { CategoryFilter } from '../../shared/components/category-filter';
import { FilterSelect } from '../../shared/components/filter-select';
import { SearchBox } from '../../shared/components/search-box';
import type { UrlState } from '../../shared/hooks/use-url-state';

const SHOW = [
  { value: 'not_added', label: 'Not added yet' },
  { value: 'added', label: 'Added' }
];

export function CatalogFilters({ url }: { url: UrlState }) {
  const { data: brands = [] } = useBrands();
  return (
    <div className='flex flex-col gap-2 xl:flex-row'>
      <SearchBox
        label='Search name, brand or barcode'
        value={url.get('q')}
        onSearch={(q) => url.replace({ q })}
      />
      <div className='flex flex-col gap-2 sm:flex-row'>
        <CategoryFilter
          value={url.get('category')}
          onChange={(category) => url.replace({ category })}
        />
        <FilterSelect
          label='Brand'
          value={url.get('brand')}
          options={brands.map(({ id, name }) => ({ value: id, label: name }))}
          onChange={(brand) => url.replace({ brand })}
        />
        <FilterSelect
          label='Show'
          value={url.get('show')}
          options={SHOW}
          onChange={(show) => url.replace({ show })}
          className='md:w-40'
        />
      </div>
    </div>
  );
}
