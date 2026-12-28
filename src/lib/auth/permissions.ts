// What a signed-in vendor user may see (KAN-169). The backend checks every call again
// (vendor.permission middleware, KAN-163); this only hides what they can't use.
import type { VendorRole, VendorUser } from './types';

export const ROLE_LABELS: Record<VendorRole, string> = {
  owner: 'Owner',
  manager: 'Manager',
  packer: 'Packer'
};

export function can(user: Pick<VendorUser, 'permissions'>, permission: string): boolean {
  return user.permissions.includes(permission);
}

/** Staff page and menu: only the owner (ticket AC "Staff menu is shown only to the vendor owner"). */
export const STAFF_PERMISSION = 'staff.manage';

/** Where a user lands after sign in: Owner/Manager on Overview, Packer on Orders (IAM-W6.1). */
export function landingPath(user: Pick<VendorUser, 'role'>): string {
  return user.role === 'packer' ? '/orders' : '/';
}

/** Backend permission codes of the vendor's own profile and locations (KAN-317). */
export const PROFILE_VIEW = 'profile.view';
export const PROFILE_MANAGE = 'profile.manage';
export const LOCATIONS_VIEW = 'locations.view';
export const LOCATIONS_MANAGE = 'locations.manage';

/** Products of the vendor, our catalog and its product requests (KAN-371). Owner and manager have both. */
export const LISTINGS_VIEW = 'listings.view';
export const LISTINGS_MANAGE = 'listings.manage';

/** The vendor's own selling prices (KAN-441). Owner and manager have both. */
export const PRICES_VIEW = 'prices.view';
export const PRICES_MANAGE = 'prices.manage';

/** Stock of the vendor, counted by hand or with a file (KAN-502). Owner and manager have both. */
export const INVENTORY_VIEW = 'inventory.view';
export const INVENTORY_MANAGE = 'inventory.manage';
