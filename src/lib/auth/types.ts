// Vendor auth types (KAN-169). The browser never sees tokens: only `VendorUser` comes back from
// our /api/auth/* route handlers and server components.

/** Fixed vendor portal roles (IAM-W6, backend VendorRole). */
export type VendorRole = 'owner' | 'manager' | 'packer';

export interface VendorUser {
  id: string;
  name: string;
  /** +91XXXXXXXXXX: the login id. */
  phone: string;
  email: string | null;
  role: VendorRole;
  /** Permission codes from the backend, e.g. staff.manage, orders.view (KAN-163 VendorRole). */
  permissions: string[];
  /** The vendor (store) this login belongs to. Never sent back to the backend: it scopes by token. */
  vendorId: string;
}

export interface AuthTokens {
  accessToken: string;
  /** Unix seconds. */
  accessExpiresAt: number;
  refreshToken: string;
  /** Unix seconds. */
  refreshExpiresAt: number;
}

export interface SignInResult {
  user: VendorUser;
  tokens: AuthTokens;
}

/**
 * One adapter per auth backend: `mock` (local, e2e, dev until the backend is deployed) and
 * `laravel` (qc-backend /vendor/v1/auth, KAN-163). Every method throws `AuthError` on failure.
 */
export interface VendorAuthAdapter {
  login(identifier: string, password: string, remember: boolean): Promise<SignInResult>;
  refresh(refreshToken: string): Promise<SignInResult>;
  logout(accessToken: string): Promise<void>;
  /** The user for a valid access token, or null. */
  me(accessToken: string): Promise<VendorUser | null>;
  /** Always resolves for an unknown account (no account leak); RATE_LIMITED after 3 per hour. */
  forgotPassword(identifier: string): Promise<void>;
  /** Forgot-password link or invite link (set your password). */
  resetPassword(token: string, password: string): Promise<void>;
}
