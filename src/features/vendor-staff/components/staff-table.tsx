'use client';

import {
  Button,
  DataTable,
  buttonVariants,
  type DataTableFilter,
  type DataTableQuery
} from '@kiranamart/ui-web';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useVendorStaffList } from '../api/use-vendor-staff-list';
import { ROLE_LABELS, STATUS_LABELS } from '../lib/format';
import { STAFF_PATH } from '../lib/paths';
import type { VendorStaffRole, VendorStaffStatus } from '../types';
import { LoadError } from './load-error';
import { staffColumns } from './staff-columns';

const ROLES = ['owner', 'manager', 'packer'] as const satisfies readonly VendorStaffRole[];
const STATUSES = ['active', 'invited', 'inactive'] as const satisfies readonly VendorStaffStatus[];
const PAGE_SIZE = 20;
const PAGE_SIZES = [10, 20, 50];

const pick = <T extends string>(values: readonly T[], value: string | null): T | null =>
  values.find((v) => v === value) ?? null;

/** The backend filters by one role and one status: keep the last value picked. */
const lastOf = (values: string[] | undefined) =>
  values && values.length > 0 ? values[values.length - 1] : null;

/**
 * IAM-W6.2 staff list: search (name or mobile, from 2 characters, 300 ms), role and status
 * filters, server paging. Everything is in the URL (?q=&role=&status=&page=&size=), so a
 * filtered list survives refresh and Back.
 */
export function StaffTable() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const url = {
    q: params.get('q') ?? '',
    role: pick(ROLES, params.get('role')),
    status: pick(STATUSES, params.get('status')),
    page: Math.max(1, Number(params.get('page')) || 1),
    size: PAGE_SIZES.includes(Number(params.get('size'))) ? Number(params.get('size')) : PAGE_SIZE
  };

  const list = useVendorStaffList({
    page: url.page,
    perPage: url.size,
    search: url.q,
    role: url.role,
    status: url.status
  });

  const setUrl = (
    next: Partial<Record<'q' | 'role' | 'status' | 'page' | 'size', string | null>>
  ) => {
    const search = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(next)) {
      if (value) search.set(key, value);
      else search.delete(key);
    }
    const query = search.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const query: DataTableQuery = {
    pageIndex: url.page - 1,
    pageSize: url.size,
    sort: null,
    search: url.q,
    filters: { role: url.role ? [url.role] : [], status: url.status ? [url.status] : [] }
  };

  const onQueryChange = (next: DataTableQuery) =>
    setUrl({
      q: next.search || null,
      role: pick(ROLES, lastOf(next.filters.role)),
      status: pick(STATUSES, lastOf(next.filters.status)),
      page: next.pageIndex > 0 ? String(next.pageIndex + 1) : null,
      size: next.pageSize === PAGE_SIZE ? null : String(next.pageSize)
    });

  const filters: DataTableFilter[] = [
    { id: 'role', title: 'Role', options: ROLES.map((r) => ({ label: ROLE_LABELS[r], value: r })) },
    {
      id: 'status',
      title: 'Status',
      options: STATUSES.map((s) => ({ label: STATUS_LABELS[s], value: s }))
    }
  ];

  const filtered = url.q !== '' || url.role !== null || url.status !== null;
  const clearFilters = () => setUrl({ q: null, role: null, status: null, page: null });

  if (list.isError && !list.data) {
    return <LoadError what='staff' error={list.error} onRetry={() => void list.refetch()} />;
  }

  const rows = list.data?.data ?? [];
  // Only the owner exists (made by KiranaMart at onboarding): the "empty" state.
  const onlyOwner = !filtered && !list.isFetching && rows.length === 1 && rows[0].role === 'owner';

  return (
    <div className='flex flex-col gap-4'>
      <DataTable
        aria-label='Staff'
        columns={staffColumns}
        data={rows}
        rowCount={list.data?.meta.total ?? 0}
        query={query}
        onQueryChange={onQueryChange}
        getRowId={(s) => s.id}
        loading={list.isFetching}
        filters={filters}
        searchPlaceholder='Search name or mobile'
        pageSizeOptions={PAGE_SIZES}
        emptyMessage={
          <div className='flex flex-col items-center gap-2 py-6'>
            <p className='font-medium'>No staff match these filters</p>
            <p className='text-muted-foreground text-sm'>
              Try a different name or remove a filter.
            </p>
            <Button variant='outline' size='sm' onClick={clearFilters}>
              Clear filters
            </Button>
          </div>
        }
      />
      {onlyOwner && (
        <div className='flex flex-col items-center gap-2 rounded-xl border border-dashed p-8 text-center'>
          <p className='font-semibold'>Only you so far</p>
          <p className='text-muted-foreground max-w-md text-sm'>
            Add a manager or packers so they can sign in and handle orders and stock for your store.
          </p>
          <Link href={`${STAFF_PATH}/new`} className={buttonVariants({ size: 'sm' })}>
            Add your first staff member
          </Link>
        </div>
      )}
    </div>
  );
}
