import { NextRequest, NextResponse } from 'next/server';
import { errorResponse } from '@/lib/api-error';
import { findGuestOrder } from '@/lib/orders';

/** Gives a customer without an account the link to their order. */
export async function POST(request: NextRequest) {
  try {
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
