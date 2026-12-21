// Display helpers for the staff screens (IAM-W6.2). Times are shown in India time.
import type { VendorStaffRole, VendorStaffStatus } from '../types';

export const ROLE_LABELS: Record<VendorStaffRole, string> = {
  owner: 'Owner',
  manager: 'Manager',
  packer: 'Packer'
};

export const STATUS_LABELS: Record<VendorStaffStatus, string> = {
  active: 'Active',
  invited: 'Invited',
  inactive: 'Inactive'
};

const TZ = 'Asia/Kolkata';

/** "+919731045520" -> "97310 45520". */
export function formatMobile(phone: string): string {
  const digits = phone.replace(/^\+91/, '');
  return /^\d{10}$/.test(digits) ? `${digits.slice(0, 5)} ${digits.slice(5)}` : phone;
}

/** "+919731045520" -> "9731045520" (form value). */
export const mobileDigits = (phone: string) => phone.replace(/^\+91/, '');

/** "05 Dec 2026". */
export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: TZ
  });
}

const dayKey = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: TZ });

/** Last login: "Never", "Today 08:40", "Yesterday", "12 Dec". */
export function formatLastLogin(iso: string | null, now = new Date()): string {
  if (!iso) return 'Never';
  const at = new Date(iso);
  const yesterday = new Date(now.getTime() - 86_400_000);
  if (dayKey(at) === dayKey(now)) {
    const time = at.toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: TZ
    });
    return `Today ${time}`;
  }
  if (dayKey(at) === dayKey(yesterday)) return 'Yesterday';
  return at.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', timeZone: TZ });
}
