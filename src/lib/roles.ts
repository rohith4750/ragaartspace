// Who may do what in the dashboard, all in one place. Used by the menu, the pages and the server.

import { IS_SHOP_ONLY } from '@/lib/site';

export const ADMINS = ['ADMIN'];
/** Products, orders and shipments, but nothing that moves money. */
export const MANAGERS = ['ADMIN', 'MANAGER'];
/** Everyone who works for the shop. Staff only see parcels that were sent. */
export const TEAM = ['ADMIN', 'MANAGER', 'STAFF'];

/** Every page of the dashboard, and who may open it. */
export const PAGE_ROLES = {
  '/dashboard': MANAGERS,
  '/dashboard/artworks': MANAGERS,
  '/dashboard/reels': ADMINS,
  '/dashboard/orders': MANAGERS,
  '/dashboard/payments': ADMINS,
  '/dashboard/custom-orders': ADMINS,
  '/dashboard/shipments': TEAM,
  '/dashboard/couriers': ADMINS,
  '/dashboard/returns': ADMINS,
  '/dashboard/coupons': ADMINS,
  '/dashboard/settings': ADMINS,
  '/dashboard/audit': ADMINS,
  '/dashboard/users': ADMINS,
  '/dashboard/profile': TEAM,
} as const;

export const hasRole = (role: unknown, roles: readonly string[]) => typeof role === 'string' && roles.includes(role);

/** Pages that are not in the list are only for admins. */
export function canOpen(pathname: string, role: unknown) {
  const page = Object.keys(PAGE_ROLES)
    .filter((path) => pathname === path || (path !== '/dashboard' && pathname.startsWith(`${path}/`)))
    .at(0) as keyof typeof PAGE_ROLES | undefined;
  return hasRole(role, page ? PAGE_ROLES[page] : ADMINS);
}

/** Where someone starts after logging in. In the shop, the team are customers like everyone else. */
export function homeOf(role: unknown) {
  if (IS_SHOP_ONLY) return '/';
  if (hasRole(role, MANAGERS)) return '/dashboard';
  return hasRole(role, TEAM) ? '/dashboard/shipments' : '/';
}
