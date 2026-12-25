import { NextRequest, NextResponse } from 'next/server';
import { errorResponse } from '@/lib/api-error';
import { getOrderAccess } from '@/lib/order-access';
import { cancelOrder } from '@/lib/orders';
import { prisma } from '@/lib/prisma';

/** The customer or an admin cancels an order that has not shipped. */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { token, reason } = await request.json();

    const order = await prisma.order.findUnique({ where: { id } });
    const access = order && (await getOrderAccess(order, token));
    if (!access?.isAllowed) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    const given = typeof reason === 'string' ? reason.trim().slice(0, 300) : '';
    await cancelOrder(id, given || (access.isCustomer ? 'Cancelled by the customer' : 'Cancelled by the studio'));
    return NextResponse.json({ success: true });
  } catch (error) {
    return errorResponse(error, 'We could not cancel this order. Please try again.');
  }
}
