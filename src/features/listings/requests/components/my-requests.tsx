'use client';

import { Button, buttonVariants, cn } from '@kiranamart/ui-web';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { LoadFailed } from '@/components/load-failed';
import { PageHeader } from '@/components/page-header';
import { ListSkeleton } from '../../shared/components/list-skeleton';
import { NothingHere } from '../../shared/components/nothing-here';
import { Pager } from '../../shared/components/pager';
import { SearchBox } from '../../shared/components/search-box';
import { useUrlState } from '../../shared/hooks/use-url-state';
import { CATALOG_PATH, NEW_REQUEST_PATH, PRODUCTS_PATH } from '../../shared/lib/paths';
import { useRequestList } from '../api/use-request-list';
import { RequestCards } from './request-cards';
import { RequestTable } from './request-table';
import { RequestTabs, requestTabOf } from './request-tabs';

/** /products/requests (CAT-W4.2): what this shop asked for, newest first. */
export function MyRequests({ canManage }: { canManage: boolean }) {
  const url = useUrlState();
  const search = url.get('q');
  const tab = requestTabOf(url.get('status'));
  const { data, error, refetch, isPlaceholderData } = useRequestList({
    ...(tab !== 'all' && { status: tab }),
    ...(search && { search }),
    ...(url.page > 1 && { page: url.page })
  });
  const requests = data?.data ?? [];
  const none = data !== undefined && data.meta.status_counts.all === 0 && !search;

  return (
    <>
      <PageHeader
        title='My requests'
        breadcrumbs={
          <Breadcrumbs
            items={[{ label: 'Products', href: PRODUCTS_PATH }, { label: 'My requests' }]}
          />
        }
        actions={
          canManage && !none ? (
            <Link
              href={NEW_REQUEST_PATH}
              className={buttonVariants({ size: 'lg', className: 'w-full sm:w-auto' })}
            >
              <Plus aria-hidden='true' />
              Request a new product
            </Link>
          ) : null
        }
      />
      {none ? (
        <NothingHere
          title='No requests yet'
          action={
            <Link href={CATALOG_PATH} className={buttonVariants({ size: 'lg' })}>
              Look in the catalog
            </Link>
          }
        >
          Most products are already in our catalog, so look there first. If yours is missing, send
          it to us.
        </NothingHere>
      ) : (
        <>
          <RequestTabs url={url} current={tab} counts={data?.meta.status_counts} />
          <div className='flex max-w-xl'>
            <SearchBox
              label='Search product, barcode or number'
              value={search}
              onSearch={(q) => url.replace({ q })}
            />
          </div>
          {!data && error && (
            <LoadFailed what='your requests' error={error} onRetry={() => void refetch()} />
          )}
          {!data && !error && <ListSkeleton label='Loading your requests' />}
          {data &&
            requests.length === 0 &&
            (search ? (
              <NothingHere
                title='No requests match'
                action={
                  <Button variant='outline' size='lg' onClick={() => url.replace({ q: null })}>
                    Clear search
                  </Button>
                }
              >
                Try another name or number.
              </NothingHere>
            ) : (
              <NothingHere title={tab === 'waiting' ? 'Nothing is waiting' : 'No requests here'}>
                {tab === 'waiting'
                  ? 'Every request has an answer.'
                  : 'Look in the other tabs for the rest of your requests.'}
              </NothingHere>
            ))}
          {data && requests.length > 0 && (
            <div className={cn('flex flex-col gap-4', isPlaceholderData && 'opacity-60')}>
              <div className='hidden rounded-xl border md:block'>
                <RequestTable requests={requests} canManage={canManage} />
              </div>
              <div className='md:hidden'>
                <RequestCards requests={requests} canManage={canManage} />
              </div>
              <Pager
                meta={data.meta}
                noun='request'
                onPage={(page) => url.push({ page: page > 1 ? String(page) : null })}
              />
            </div>
          )}
        </>
      )}
    </>
  );
}
