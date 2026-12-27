import { NextRequest, NextResponse } from 'next/server';
import { errorResponse } from '@/lib/api-error';
import { logAudit } from '@/lib/audit';
import { getSessionOf } from '@/lib/auth';
import { getOrderAccess } from '@/lib/order-access';
import { DISPATCHED_STATUSES } from '@/lib/order-status';
import { recordPayment, refreshUnpaidOrder, updateFulfilment } from '@/lib/orders';
import { prisma } from '@/lib/prisma';
import { ADMINS, hasRole, MANAGERS, TEAM } from '@/lib/roles';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const order = await prisma.order.findUnique({ where: { id } });

    // The same answer for "not yours" and "does not exist", so ids can't be probed.
    const token = request.nextUrl.searchParams.get('token');
    if (!order || !(await getOrderAccess(order, token)).isAllowed) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    await refreshUnpaidOrder(order);
    return NextResponse.json(
      await prisma.order.findUnique({
        where: { id },
        omit: { accessToken: true },
        include: { items: true, shipments: true },
      })
    );
  } catch (error) {
    return errorResponse(error, 'Failed to fetch order');
  }
}

/**
 * Admins can mark an order as paid by hand. Managers can move it along, and staff can only update
 * a parcel that has already been sent.
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSessionOf(TEAM);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    const { markPaid, orderStatus, shipmentStatus, courierPartner, trackingId } = await request.json();
    const { role } = session.user;
    const isParcelOnly = !orderStatus && DISPATCHED_STATUSES.includes(order.orderStatus);
    if ((markPaid && !hasRole(role, ADMINS)) || (!hasRole(role, MANAGERS) && !isParcelOnly)) {
      return NextResponse.json({ error: 'Your account is not allowed to do this.' }, { status: 403 });
    }

    if (markPaid === true) {
      await recordPayment(id, null);
      await logAudit(session.user, {
        action: 'order.mark_paid',
        entityType: 'Order',
        entityId: id,
        summary: `Marked order #${id.slice(0, 8).toUpperCase()} as paid manually`,
      });
    }
    if (orderStatus || shipmentStatus) {
      await updateFulfilment(id, { orderStatus, shipmentStatus, courierPartner, trackingId });
      await logAudit(session.user, {
        action: 'order.update',
        entityType: 'Order',
        entityId: id,
        summary: `Updated order #${id.slice(0, 8).toUpperCase()} (${orderStatus ?? shipmentStatus}${trackingId ? ` · ${trackingId}` : ''})`,
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return errorResponse(error, 'Failed to update order');
  }
}
