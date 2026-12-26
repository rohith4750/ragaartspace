import { NextResponse } from 'next/server';
import { errorResponse } from '@/lib/api-error';
import { getSessionOf } from '@/lib/auth';
import { netRevenue, ORDER_STATUS, UNPAID_STATUSES } from '@/lib/order-status';
import { prisma } from '@/lib/prisma';
import { MANAGERS } from '@/lib/roles';

export async function GET() {
  try {
    if (!(await getSessionOf(MANAGERS))) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const [orders, totalArtworks] = await Promise.all([
      prisma.order.findMany({
        where: { orderStatus: { notIn: UNPAID_STATUSES } },
        include: { refunds: true },
      }),
      prisma.artwork.count(),
    ]);

    return NextResponse.json({
      totalOrders: orders.length,
      totalRevenue: orders.reduce((sum, order) => sum + netRevenue(order), 0),
      totalCustomers: new Set(orders.map((order) => order.email.toLowerCase())).size,
      pendingOrders: orders.filter((order) => order.orderStatus === ORDER_STATUS.PENDING).length,
      totalArtworks,
    });
  } catch (error) {
    return errorResponse(error, 'Failed to fetch analytics');
  }
}
