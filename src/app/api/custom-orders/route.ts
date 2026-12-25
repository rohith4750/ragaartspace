import { NextRequest, NextResponse } from 'next/server';
import { errorResponse, UserError } from '@/lib/api-error';
import { getAdminSession } from '@/lib/auth';
import { createCustomOrder, MAX_REQUEST_BYTES } from '@/lib/custom-orders';
import { orderNumber } from '@/lib/order-status';
import { prisma } from '@/lib/prisma';

/** Admin only: every request, newest first. The photos are fetched one by one. */
export async function GET() {
  try {
    if (!(await getAdminSession())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const customOrders = await prisma.customOrder.findMany({
      orderBy: { createdAt: 'desc' },
      include: { photos: { select: { id: true } } },
    });
    return NextResponse.json(customOrders);
  } catch (error) {
    return errorResponse(error, 'Failed to fetch custom orders');
  }
}

/** Anyone can ask for a custom order. */
export async function POST(request: NextRequest) {
  try {
    if (Number(request.headers.get('content-length')) > MAX_REQUEST_BYTES) {
      throw new UserError('Your photos are too big. Please send fewer or smaller ones.', 413);
    }

    const form = await request.formData();
    // People can't see this field. Bots fill it in, and don't need to know we noticed.
    if (form.get('website')) return NextResponse.json({ number: 'RECEIVED' }, { status: 201 });

    const { id } = await createCustomOrder(form);
    return NextResponse.json({ number: orderNumber(id) }, { status: 201 });
  } catch (error) {
    return errorResponse(error, 'We could not send your request. Please try again.');
  }
}
