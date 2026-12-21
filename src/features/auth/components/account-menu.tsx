'use client';

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@kiranamart/ui-web';
import { ChevronDown } from 'lucide-react';
import { ROLE_LABELS } from '@/lib/auth/permissions';
import type { VendorUser } from '@/lib/auth/types';
import { SignOutMenuItem } from './sign-out-button';

/** Top bar: store name + "Ramesh (Owner)", menu with Sign out (IAM-W6.2 header). */
export function AccountMenu({ user, storeName }: { user: VendorUser; storeName: string | null }) {
  const firstName = user.name.split(' ')[0];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant='ghost'
            className='h-auto gap-2 px-2 py-1 text-left'
            aria-label='Account menu'
          />
        }
      >
        <span className='flex flex-col leading-tight'>
          {storeName && (
            <span className='hidden text-xs text-muted-foreground sm:block'>{storeName}</span>
          )}
          <span className='text-sm font-semibold'>
            {firstName} ({ROLE_LABELS[user.role]})
          </span>
        </span>
        <ChevronDown aria-hidden='true' className='size-4' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='min-w-56'>
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            <span className='block font-semibold text-foreground'>{user.name}</span>
            <span className='block text-xs font-normal'>{storeName ?? user.phone}</span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <SignOutMenuItem />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
