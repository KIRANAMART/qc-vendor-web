import {
  LayoutDashboard,
  type LucideIcon,
  MapPin,
  IndianRupee,
  Package,
  ShoppingBag,
  Store,
  Tags,
  Users
} from 'lucide-react';

// One registry for the vendor portal's modules: the sidebar, mobile menu and overview cards
// are all built from it, so a new module is added here once. `permission` (KAN-169) hides a
// module from users without that backend permission; the page itself also refuses them (403).
export type VendorModule = {
  code:
    | 'overview'
    | 'orders'
    | 'products'
    | 'prices'
    | 'inventory'
    | 'locations'
    | 'staff'
    | 'profile';
  label: string;
  /** One line shown on the overview card. */
  summary: string;
  href: string;
  icon: LucideIcon;
  /** Backend permission code (KAN-163 VendorRole); none = every signed-in user. */
  permission?: string;
  /** Sidebar group: main modules on top, store settings under "Settings". */
  section: 'main' | 'settings';
};

export const VENDOR_MODULES: readonly VendorModule[] = [
  {
    code: 'overview',
    label: 'Overview',
    summary: 'Your store at a glance.',
    href: '/',
    icon: LayoutDashboard,
    section: 'main'
  },
  {
    code: 'orders',
    label: 'Orders',
    summary: 'New, packed and delivered orders for your store.',
    href: '/orders',
    icon: ShoppingBag,
    permission: 'orders.view',
    section: 'main'
  },
  {
    code: 'products',
    label: 'Products',
    summary: 'What you sell, picked from our catalog.',
    href: '/products',
    icon: Tags,
    permission: 'listings.view',
    section: 'main'
  },
  {
    code: 'prices',
    label: 'Prices',
    summary: 'Your selling price of every product, with GST.',
    href: '/prices',
    icon: IndianRupee,
    permission: 'prices.view',
    section: 'main'
  },
  {
    code: 'inventory',
    label: 'Inventory',
    summary: 'How many pieces you have, what is low and sold out.',
    href: '/inventory',
    icon: Package,
    permission: 'inventory.view',
    section: 'main'
  },
  {
    code: 'locations',
    label: 'Locations',
    summary: 'Your shops, their opening hours and how far you deliver.',
    href: '/locations',
    icon: MapPin,
    permission: 'locations.view',
    section: 'main'
  },
  {
    code: 'staff',
    label: 'Staff',
    summary: 'Managers and packers who can sign in for your store.',
    href: '/staff',
    icon: Users,
    // Only the owner (ticket AC: "Staff menu is shown only to the vendor owner").
    permission: 'staff.manage',
    section: 'settings'
  },
  {
    code: 'profile',
    label: 'Business profile',
    summary: 'Your shop name, contact, business and bank details.',
    href: '/profile',
    icon: Store,
    permission: 'profile.view',
    section: 'settings'
  }
];

export function getModule(code: VendorModule['code']): VendorModule {
  const found = VENDOR_MODULES.find((m) => m.code === code);
  if (!found) throw new Error(`Unknown vendor module: ${code}`);
  return found;
}

/** The modules a user with these permissions may open. */
export function modulesFor(permissions: readonly string[]): VendorModule[] {
  return VENDOR_MODULES.filter((m) => !m.permission || permissions.includes(m.permission));
}
