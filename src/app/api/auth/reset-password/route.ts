import { NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { errorResponse } from '@/lib/api-error';
import { findUserByResetToken } from '@/lib/password-reset';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const { token, password } = await request.json();
    if (typeof password !== 'string' || password.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters long' }, { status: 400 });
    }

    const user = typeof token === 'string' ? await findUserByResetToken(token) : null;
    if (!user) {
      return NextResponse.json(
        { error: 'This reset link has expired or was already used. Please ask for a new one.' },
        { status: 400 }
      );
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { password: await bcrypt.hash(password, 10) },
    });
    return NextResponse.json({ message: 'Password updated successfully' });
  } catch (error) {
    return errorResponse(error, 'We could not reset your password. Please try again later.');
  }
}
