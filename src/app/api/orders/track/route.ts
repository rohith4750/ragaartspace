import { NextRequest, NextResponse } from 'next/server';
import { errorResponse } from '@/lib/api-error';
import { findGuestOrder } from '@/lib/orders';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

const WINDOW_MS = 15 * 60 * 1000;

/** Gives a customer without an account the link to their order. */
export async function POST(request: NextRequest) {
  try {
    const limit = checkRateLimit(`track:${getClientIp(request)}`, 15, WINDOW_MS);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: 'Too many lookup attempts. Please try again later.' },
        { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
      );
    }

    const { orderNumber, email } = await request.json();
    const order = await findGuestOrder(orderNumber, email);
    if (!order) {
      return NextResponse.json(
        { error: 'We could not find an order with that number and email address.' },
        { status: 404 }
      );
    }
    return NextResponse.json({ url: `/orders/${order.id}?token=${order.accessToken}` });
  } catch (error) {
    return errorResponse(error, 'We could not look up your order. Please try again.');
  }
}
