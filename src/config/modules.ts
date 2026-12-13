import { LayoutDashboard, type LucideIcon, Package, ShoppingBag } from 'lucide-react';

// One registry for the vendor portal's modules: the sidebar, mobile menu and overview cards
// are all built from it, so a new module is added here once.
// Later (vendor auth ticket): each module gets a permission and a release flag, like qc-admin-web.
export type VendorModule = {
  code: 'overview' | 'orders' | 'inventory';
  label: string;
  /** One line shown on the overview card. */
  summary: string;
  href: string;
  icon: LucideIcon;
};

export const VENDOR_MODULES: readonly VendorModule[] = [
  {
    code: 'overview',
    label: 'Overview',
    summary: 'Your store at a glance.',
    href: '/',
    icon: LayoutDashboard
  },
  {
    code: 'orders',
    label: 'Orders',
    summary: 'New, packed and delivered orders for your store.',
    href: '/orders',
    icon: ShoppingBag
  },
  {
    code: 'inventory',
    label: 'Inventory',
    summary: 'Stock levels and prices of your products.',
    href: '/inventory',
    icon: Package
  }
];

export function getModule(code: VendorModule['code']): VendorModule {
  const found = VENDOR_MODULES.find((m) => m.code === code);
  if (!found) throw new Error(`Unknown vendor module: ${code}`);
  return found;
}
