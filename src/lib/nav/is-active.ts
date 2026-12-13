/**
 * True when a nav link points at the current page or one of its children
 * ("/orders" is active on "/orders/123"). The root "/" only matches itself.
 */
export function isNavItemActive(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}
