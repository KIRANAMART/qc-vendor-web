'use client';

import { cn } from '@kiranamart/ui-web';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { LoadFailed } from '@/components/load-failed';
import { PageHeader } from '@/components/page-header';
import { ListSkeleton } from '../../shared/components/list-skeleton';
import { Pager } from '../../shared/components/pager';
import { useUrlState } from '../../shared/hooks/use-url-state';
import { PRODUCTS_PATH } from '../../shared/lib/paths';
import { useCatalogProducts } from '../api/use-catalog-products';
import { AddPanel } from './add-panel';
import { AskForProduct } from './ask-for-product';
import { CatalogCards } from './catalog-cards';
import { CatalogFilters } from './catalog-filters';
import { CatalogTable } from './catalog-table';
import { NoMatch } from './no-match';

/** /products/catalog (CAT-W4.1): everything this vendor may sell, and the panel to add it. */
export function Catalog({ canManage }: { canManage: boolean }) {
  const url = useUrlState();
  const show = url.get('show');
  const { data, error, refetch, isPlaceholderData } = useCatalogProducts({
    ...(url.get('q') && { search: url.get('q') }),
    ...(url.get('category') && { category_id: url.get('category') }),
    ...(url.get('brand') && { brand_id: url.get('brand') }),
    ...((show === 'added' || show === 'not_added') && { show }),
    ...(url.page > 1 && { page: url.page })
  });
  const products = data?.data ?? [];
  const rows = {
    products,
    canManage,
    onAdd: ({ id }: { id: string }) => url.push({ add: id, ...url.keepPage })
  };
  const adding = canManage && url.get('add');

  return (
    <>
      <PageHeader
        title='Add products'
        breadcrumbs={
          <Breadcrumbs
            items={[{ label: 'Products', href: PRODUCTS_PATH }, { label: 'Add products' }]}
          />
        }
      />
      <CatalogFilters url={url} />
      {!data && error && (
        <LoadFailed what='the catalog' error={error} onRetry={() => void refetch()} />
      )}
      {!data && !error && <ListSkeleton label='Loading the catalog' />}
      {data && products.length === 0 && (
        <NoMatch
          url={url}
          // The contract has unknown[]; they are names of categories.
          outsideGroups={data.meta.outside_groups as string[]}
          canManage={canManage}
        />
      )}
      {data && products.length > 0 && (
        <div className={cn('flex flex-col gap-4', isPlaceholderData && 'opacity-60')}>
          <div className='hidden rounded-xl border md:block'>
            <CatalogTable {...rows} />
          </div>
          <div className='md:hidden'>
            <CatalogCards {...rows} />
          </div>
          <Pager
            meta={data.meta}
            noun='product'
            onPage={(next) => url.push({ page: next > 1 ? String(next) : null })}
          />
          {canManage && <AskForProduct />}
        </div>
      )}
      {adding && <AddPanel key={adding} productId={adding} url={url} />}
    </>
  );
}
