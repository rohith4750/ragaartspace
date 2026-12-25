import { NextRequest, NextResponse } from 'next/server';
import { errorResponse } from '@/lib/api-error';
import { getOrderAccess } from '@/lib/order-access';
import { prisma } from '@/lib/prisma';
import { requestReturn } from '@/lib/returns';

/** The customer asks to return items from a delivered order. */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const order = await prisma.order.findUnique({ where: { id } });
    if (!order || !(await getOrderAccess(order, body.token)).isAllowed) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    await requestReturn(id, body);
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    return errorResponse(error, 'We could not send your return request. Please try again.');
  }
}
