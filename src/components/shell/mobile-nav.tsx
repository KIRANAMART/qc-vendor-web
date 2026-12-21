'use client';

import { Button, Sheet, SheetContent, SheetTitle, SheetTrigger } from '@kiranamart/ui-web';
import { Menu } from 'lucide-react';
import { useState } from 'react';
import { SidebarNav } from './sidebar-nav';

// Menu button + slide-in sheet for small screens (the desktop sidebar is hidden below md).
export function MobileNav({ permissions }: { permissions: readonly string[] }) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={<Button variant='ghost' size='icon' className='md:hidden' aria-label='Open menu' />}
      >
        <Menu aria-hidden='true' />
      </SheetTrigger>
      <SheetContent side='left' className='p-4'>
        <SheetTitle className='text-primary text-lg font-extrabold'>KiranaMart Vendor</SheetTitle>
        <SidebarNav permissions={permissions} onNavigate={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}
