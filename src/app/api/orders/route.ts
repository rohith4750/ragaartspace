import { after, NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { errorResponse } from '@/lib/api-error';
import { authOptions, getAdminSession } from '@/lib/auth';
import { paymentDetails, placeOrder, releaseExpiredOrders } from '@/lib/orders';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    if (!(await getAdminSession())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    after(() => releaseExpiredOrders());

    const orders = await prisma.order.findMany({
      omit: { accessToken: true },
      include: {
        items: true,
        shipments: true,
        refunds: { orderBy: { createdAt: 'asc' } },
        returnRequests: { include: { items: true }, orderBy: { createdAt: 'asc' } },
        invoice: { select: { number: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(orders);
  } catch (error) {
    return errorResponse(error, 'Failed to fetch orders');
  }
}

/** Starts a checkout: creates an unpaid order and returns what Razorpay's window needs. */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const order = await placeOrder(await request.json(), session?.user?.id ?? null);

    return NextResponse.json(
      { orderId: order.id, token: order.accessToken, payment: paymentDetails(order) },
      { status: 201 }
    );
  } catch (error) {
    return errorResponse(error, 'We could not place your order, and you have not been charged. Please try again.');
  }
}
