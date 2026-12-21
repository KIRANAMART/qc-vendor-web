'use client';

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@kiranamart/ui-web';
import { Lock, MoreHorizontal } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { staffEditPath } from '../lib/paths';
import type { VendorStaff } from '../types';
import { StaffStatusDialog } from './staff-status-dialog';

/**
 * Row menu (IAM-W6.2): Edit, Deactivate / Reactivate. The owner row has no menu, only a lock:
 * nobody can change or deactivate the owner from the portal (owner change goes through support).
 */
export function StaffRowActions({ staff }: { staff: VendorStaff }) {
  const router = useRouter();
  const [dialogOpen, setDialogOpen] = useState(false);

  if (staff.role === 'owner') {
    return (
      <span className='text-muted-foreground inline-flex items-center gap-1 text-xs'>
        <Lock aria-hidden='true' className='size-3.5' />
        <span className='sr-only'>Owner, can&apos;t be changed here</span>
      </span>
    );
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button variant='outline' size='icon-sm' aria-label={`Actions for ${staff.name}`} />
          }
        >
          <MoreHorizontal aria-hidden='true' />
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end'>
          <DropdownMenuItem onClick={() => router.push(staffEditPath(staff.id))}>
            Edit
          </DropdownMenuItem>
          {staff.status === 'inactive' ? (
            <DropdownMenuItem onClick={() => setDialogOpen(true)}>Reactivate</DropdownMenuItem>
          ) : (
            <DropdownMenuItem variant='destructive' onClick={() => setDialogOpen(true)}>
              Deactivate
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <StaffStatusDialog staff={staff} open={dialogOpen} onOpenChange={setDialogOpen} />
    </>
  );
}
