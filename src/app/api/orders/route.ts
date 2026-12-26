import { after, NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { errorResponse } from '@/lib/api-error';
import { authOptions, getSessionOf } from '@/lib/auth';
import { paymentDetails, placeOrder, releaseExpiredOrders } from '@/lib/orders';
import { DISPATCHED_STATUSES } from '@/lib/order-status';
import { prisma } from '@/lib/prisma';
import { hasRole, MANAGERS, TEAM } from '@/lib/roles';

export async function GET() {
  try {
    const session = await getSessionOf(TEAM);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    after(() => releaseExpiredOrders());

    // Staff only get what they need to follow a parcel: no email addresses, prices or payments.
    if (!hasRole(session.user.role, MANAGERS)) {
      return NextResponse.json(
        await prisma.order.findMany({
          where: { orderStatus: { in: DISPATCHED_STATUSES } },
          select: {
            id: true,
            customerName: true,
            phone: true,
            address: true,
            orderStatus: true,
            createdAt: true,
            shipments: true,
          },
          orderBy: { createdAt: 'desc' },
        })
      );
    }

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
