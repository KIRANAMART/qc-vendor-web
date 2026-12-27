'use client';

import { DropdownMenuItem } from '@kiranamart/ui-web';
import { LogOut } from 'lucide-react';
import { clearDrafts } from '@/lib/forms/draft';
import { useLogout } from '../api/use-logout';

/** Sign out of this device (no confirm, IAM-W6), then the login page says "You are signed out". */
export function SignOutMenuItem() {
  const logout = useLogout();
  return (
    <DropdownMenuItem
      disabled={logout.isPending}
      onClick={async () => {
        clearDrafts();
        try {
          await logout.mutateAsync();
        } catch {
          // Cookies may still be there: the login page below shows the real state.
        }
        window.location.assign('/login?reason=signed-out');
      }}
    >
      <LogOut aria-hidden='true' />
      Sign out
    </DropdownMenuItem>
  );
}
