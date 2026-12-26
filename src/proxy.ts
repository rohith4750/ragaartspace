import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { canOpen, hasRole, homeOf, MANAGERS, TEAM } from '@/lib/roles';
import { IS_ADMIN_ONLY, SITE } from '@/lib/site';
import { isInvoice, isOnSite } from '@/lib/site-routes';

const SIGNED_OUT_PAGES = ['/login', '/admin/login', '/admin/forgot-password', '/admin/reset-password'];

/** "/%61dmin" is the same page as "/admin". */
function readable(pathname: string) {
  try {
    return decodeURIComponent(pathname);
  } catch {
    return pathname;
  }
}

export async function proxy(request: NextRequest) {
  const pathname = readable(request.nextUrl.pathname);
  const goTo = (path: string) => NextResponse.redirect(new URL(path, request.url));
  const logIn = (page: string) => goTo(`${page}?callbackUrl=${encodeURIComponent(pathname)}`);

  // --- The shop and the admin as two websites: each has only its own pages and actions ---
  if (IS_ADMIN_ONLY && ['/', '/admin'].includes(pathname)) return goTo('/dashboard');
  if (IS_ADMIN_ONLY && pathname === '/login') return goTo('/admin/login');
  if (!isOnSite(SITE, pathname, request.method)) {
    return pathname.startsWith('/api/')
      ? NextResponse.json({ error: 'Not found' }, { status: 404 })
      : NextResponse.rewrite(new URL('/page-not-found', request.url));
  }

  const isAdminPage = /^\/admin(\/|$)/.test(pathname);
  const isDashboard = /^\/dashboard(\/|$)/.test(pathname);
  const isAdminInvoice = IS_ADMIN_ONLY && isInvoice(pathname);

  // Pages for everyone, and pages for people who are signed out (avoid redirect loops)
  if (!(isAdminPage || isDashboard || isAdminInvoice) || SIGNED_OUT_PAGES.includes(pathname)) {
    return NextResponse.next();
  }

  // Get the JWT token from the session cookie
  const token = await getToken({
    req: request,
    secret: process.env.NEXTAUTH_SECRET,
  });

  // --- Admin routes: require ADMIN role ---
  if (isAdminPage) {
    return token?.role === 'ADMIN' ? NextResponse.next() : logIn('/admin/login');
  }

  // --- Dashboard routes: only for the team, and each role has its own pages ---
  if (!token || !hasRole(token.role, TEAM)) return logIn(IS_ADMIN_ONLY ? '/admin/login' : '/login');
  const isAllowed = isAdminInvoice ? hasRole(token.role, MANAGERS) : canOpen(pathname, token.role);
  return isAllowed ? NextResponse.next() : goTo(homeOf(token.role));
}

export const config = {
  // Everything except files.
  matcher: ['/((?!_next/static/|_next/image|favicon.ico$|logo.jpg$|images/|uploads/).*)'],
};
