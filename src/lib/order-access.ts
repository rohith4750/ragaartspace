import crypto from 'crypto';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { IS_SHOP_ONLY } from '@/lib/site';

function isSameToken(given: string, expected: string) {
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/**
 * Who is looking at this order? `isCustomer` is true for the account that placed
 * it and for anyone holding its secret link, which is how guests get in.
 */
export async function getOrderAccess(
  order: { userId: string | null; accessToken: string },
  token?: unknown
) {
  const session = await getServerSession(authOptions);
  const isAdmin = !IS_SHOP_ONLY && session?.user?.role === 'ADMIN';
  const ownsOrder = order.userId !== null && order.userId === session?.user?.id;
  const hasLink = typeof token === 'string' && isSameToken(token, order.accessToken);
  const isCustomer = ownsOrder || hasLink;

  return { isAdmin, isCustomer, isAllowed: isAdmin || isCustomer };
}
