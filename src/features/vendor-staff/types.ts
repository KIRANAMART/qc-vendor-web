import type { components } from '@kiranamart/api-vendor';

/** One staff member as /vendor/v1/access/staff returns it (KAN-163). */
export type VendorStaff = components['schemas']['VendorStaffResource'];
export type VendorStaffStatus = components['schemas']['VendorUserStatus'];
export type VendorStaffRole = components['schemas']['VendorRole'];
/** Roles the owner can give: never "owner" (owner change goes through support). */
export type AssignableRole = Exclude<VendorStaffRole, 'owner'>;
