'use client';

import { useCategories } from '../api/use-categories';
import { FilterSelect } from './filter-select';

/** A category means everything below it, too. */
export function CategoryFilter({
  value,
  onChange
}: {
  value: string;
  onChange: (categoryId: string) => void;
}) {
  const { data = [] } = useCategories();
  return (
    <FilterSelect
      label='Category'
      value={value}
      options={data.map(({ id, path }) => ({ value: id, label: path.join(' / ') }))}
      onChange={onChange}
    />
  );
}
