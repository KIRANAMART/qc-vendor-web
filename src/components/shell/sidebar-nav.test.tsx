import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SidebarNav } from './sidebar-nav';

const pathname = vi.hoisted(() => ({ current: '/' }));
vi.mock('next/navigation', () => ({ usePathname: () => pathname.current }));

describe('SidebarNav', () => {
  beforeEach(() => {
    pathname.current = '/';
  });

  it('links to every module from the registry', () => {
    render(<SidebarNav />);
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(nav).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Overview' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'Orders' })).toHaveAttribute('href', '/orders');
    expect(screen.getByRole('link', { name: 'Inventory' })).toHaveAttribute('href', '/inventory');
  });

  it('marks only the current module as the current page', () => {
    pathname.current = '/orders/123';
    render(<SidebarNav />);
    expect(screen.getByRole('link', { name: 'Orders' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Overview' })).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('link', { name: 'Inventory' })).not.toHaveAttribute('aria-current');
  });

  it('calls onNavigate when a link is clicked (closes the mobile menu)', () => {
    const onNavigate = vi.fn();
    render(<SidebarNav onNavigate={onNavigate} />);
    const link = screen.getByRole('link', { name: 'Inventory' });
    link.addEventListener('click', (e) => e.preventDefault()); // jsdom can't navigate
    link.click();
    expect(onNavigate).toHaveBeenCalledOnce();
  });
});
