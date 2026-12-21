import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SidebarNav } from './sidebar-nav';

const pathname = vi.hoisted(() => ({ current: '/' }));
vi.mock('next/navigation', () => ({ usePathname: () => pathname.current }));

const OWNER = ['staff.view', 'staff.manage', 'orders.view', 'inventory.view'];
const MANAGER = ['staff.view', 'orders.view', 'inventory.view'];
const PACKER = ['orders.view', 'orders.pack'];

describe('SidebarNav', () => {
  beforeEach(() => {
    pathname.current = '/';
  });

  it('links the owner to every module, Staff under Settings', () => {
    render(<SidebarNav permissions={OWNER} />);
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Overview' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'Orders' })).toHaveAttribute('href', '/orders');
    expect(screen.getByRole('link', { name: 'Inventory' })).toHaveAttribute('href', '/inventory');
    expect(screen.getByRole('link', { name: 'Staff' })).toHaveAttribute('href', '/staff');
    expect(screen.getByText('Settings')).toBeInTheDocument();
  });

  it('shows the Staff menu only to the owner', () => {
    const { unmount } = render(<SidebarNav permissions={MANAGER} />);
    expect(screen.queryByRole('link', { name: 'Staff' })).not.toBeInTheDocument();
    expect(screen.queryByText('Settings')).not.toBeInTheDocument();
    unmount();
    render(<SidebarNav permissions={PACKER} />);
    expect(screen.queryByRole('link', { name: 'Staff' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Inventory' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Orders' })).toBeInTheDocument();
  });

  it('marks only the current module as the current page', () => {
    pathname.current = '/staff/vu_3/edit';
    render(<SidebarNav permissions={OWNER} />);
    expect(screen.getByRole('link', { name: 'Staff' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Overview' })).not.toHaveAttribute('aria-current');
  });

  it('calls onNavigate when a link is clicked (closes the mobile menu)', () => {
    const onNavigate = vi.fn();
    render(<SidebarNav permissions={OWNER} onNavigate={onNavigate} />);
    const link = screen.getByRole('link', { name: 'Inventory' });
    link.addEventListener('click', (e) => e.preventDefault()); // jsdom can't navigate
    link.click();
    expect(onNavigate).toHaveBeenCalledOnce();
  });
});
