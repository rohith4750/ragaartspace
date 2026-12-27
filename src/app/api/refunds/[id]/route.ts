import { NextRequest, NextResponse } from 'next/server';
import { errorResponse, UserError } from '@/lib/api-error';
import { logAudit } from '@/lib/audit';
import { getAdminSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { markRefundDone, sendRefund } from '@/lib/refunds';

/** Admin only: try a failed refund again, or record one that was paid back by hand. */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    if (!(await prisma.refund.findUnique({ where: { id } }))) {
      return NextResponse.json({ error: 'Refund not found' }, { status: 404 });
    }

    const { action } = await request.json();
    if (action === 'retry') {
      await sendRefund(id);
      const { failureReason } = await prisma.refund.findUniqueOrThrow({ where: { id } });
      if (failureReason) throw new UserError(`Razorpay refused the refund: ${failureReason}`, 502);
    } else if (action === 'mark-done') {
      if (!(await markRefundDone(id))) {
        throw new UserError('This refund is already on its way or done.', 409);
      }
    } else {
      return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
    }
    await logAudit(session.user, {
      action: `refund.${action}`,
      entityType: 'Refund',
      entityId: id,
      summary: `Refund ${id.slice(0, 8).toUpperCase()} action: ${action}`,
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    return errorResponse(error, 'Failed to update the refund');
  }
}
