import { after, NextResponse } from 'next/server';
import { errorResponse } from '@/lib/api-error';
import { sendPasswordResetEmail } from '@/lib/mail';
import { createResetToken, STAFF_ROLES } from '@/lib/password-reset';
import { prisma } from '@/lib/prisma';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

const WINDOW_MS = 15 * 60 * 1000;

export async function POST(request: Request) {
  try {
    const ipLimit = checkRateLimit(`forgot-ip:${getClientIp(request)}`, 10, WINDOW_MS);
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: 'Too many requests. Please try again later.' },
        { status: 429, headers: { 'Retry-After': String(ipLimit.retryAfterSeconds) } }
      );
    }

    const { email } = await request.json();
    if (typeof email !== 'string' || !email.trim()) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const emailLimit = checkRateLimit(`forgot-email:${normalizedEmail}`, 3, WINDOW_MS);
    if (emailLimit.allowed) {
      const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
      if (user && STAFF_ROLES.includes(user.role)) {
        const token = createResetToken(user);
        after(() => sendPasswordResetEmail(user.email, token));
      }
    }

    // The same answer either way, so nobody can find out which emails have an account.
    return NextResponse.json({ message: 'If this email has an admin account, a reset link is on its way.' });
  } catch (error) {
    return errorResponse(error, 'We could not send a reset link. Please try again later.');
  }
}
