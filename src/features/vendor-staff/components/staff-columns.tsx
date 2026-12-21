import type { DataTableColumn } from '@kiranamart/ui-web';
import Link from 'next/link';
import { ROLE_LABELS, formatDate, formatLastLogin, formatMobile } from '../lib/format';
import { staffEditPath } from '../lib/paths';
import type { VendorStaff } from '../types';
import { StaffRoleBadge, StaffStatusBadge } from './staff-badges';
import { StaffRowActions } from './staff-row-actions';

/** Columns below md are hidden; the name cell then also shows role and mobile (card style). */
const wide = 'hidden md:table-cell';

/** IAM-W6.2 columns: name + email, mobile, role, added, status, last login, row menu. */
export const staffColumns: DataTableColumn<VendorStaff>[] = [
  {
    id: 'name',
    header: 'Name',
    cell: (s) => (
      <div className='flex flex-col'>
        {s.role === 'owner' ? (
          <span className='font-semibold'>{s.name}</span>
        ) : (
          <Link
            href={staffEditPath(s.id)}
            className='text-primary font-semibold underline-offset-4 hover:underline'
          >
            {s.name}
          </Link>
        )}
        <span className='text-muted-foreground hidden text-xs md:block'>
          {s.email ?? 'No email'}
        </span>
        <span className='text-muted-foreground text-xs md:hidden'>
          {ROLE_LABELS[s.role]} · {formatMobile(s.phone)}
        </span>
      </div>
    )
  },
  { id: 'mobile', header: 'Mobile', className: wide, cell: (s) => formatMobile(s.phone) },
  { id: 'role', header: 'Role', className: wide, cell: (s) => <StaffRoleBadge role={s.role} /> },
  { id: 'added', header: 'Added', className: wide, cell: (s) => formatDate(s.created_at) },
  { id: 'status', header: 'Status', cell: (s) => <StaffStatusBadge status={s.status} /> },
  {
    id: 'last_login',
    header: 'Last login',
    className: wide,
    cell: (s) => formatLastLogin(s.last_login_at)
  },
  { id: 'actions', header: '', align: 'end', cell: (s) => <StaffRowActions staff={s} /> }
];
