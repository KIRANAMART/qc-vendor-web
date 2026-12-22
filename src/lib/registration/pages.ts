// Vendor registration pages (KAN-320, wireframe VND-W3). Used by the proxy, so no React in here.

export const REGISTER_PATH = '/register';
export const APPLICATION_PATH = '/application';

/** /register, /register/<step> and /application: outside the portal, with their own session. */
export function isRegistrationPage(pathname: string): boolean {
  return [REGISTER_PATH, APPLICATION_PATH].some(
    (page) => pathname === page || pathname.startsWith(`${page}/`)
  );
}
