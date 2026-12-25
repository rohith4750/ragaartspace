import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/prisma';

/** Accounts that can sign in at /admin/login and reset their password there. */
export const STAFF_ROLES = ['ADMIN', 'MANAGER', 'STAFF'];

/**
 * The key includes the current password hash, so changing the password makes
 * every earlier reset link stop working. That is what makes a link single-use.
 */
function signingKey(passwordHash: string) {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error('NEXTAUTH_SECRET must be set to create or check password reset links.');
  return `${secret}:${passwordHash}`;
}

export function createResetToken(user: { id: string; password: string }) {
  return jwt.sign({}, signingKey(user.password), { subject: user.id, expiresIn: '1h' });
}

/** The account a reset link belongs to, or null if the link is invalid, used or expired. */
export async function findUserByResetToken(token: string) {
  const id = jwt.decode(token)?.sub;
  if (typeof id !== 'string') return null;
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user || !STAFF_ROLES.includes(user.role)) return null;

  const key = signingKey(user.password);
  try {
    jwt.verify(token, key, { algorithms: ['HS256'] });
    return user;
  } catch {
    return null;
  }
}
