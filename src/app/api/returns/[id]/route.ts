import { NextRequest, NextResponse } from 'next/server';
import { errorResponse } from '@/lib/api-error';
import { logAudit } from '@/lib/audit';
import { getAdminSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { answerReturn, completeReturn } from '@/lib/returns';

/** Admin only: approve, reject or complete a return request. */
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
    if (!(await prisma.returnRequest.findUnique({ where: { id } }))) {
      return NextResponse.json({ error: 'Return request not found' }, { status: 404 });
    }

    const { action, note, restock } = await request.json();
    if (action === 'approve' || action === 'reject') {
      await answerReturn(id, action === 'approve', typeof note === 'string' ? note.trim() : '');
    } else if (action === 'complete') {
      await completeReturn(id, restock === true);
    } else {
      return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
    }
    await logAudit(session.user, {
      action: `return.${action}`,
      entityType: 'ReturnRequest',
      entityId: id,
      summary: `Return ${id.slice(0, 8).toUpperCase()} action: ${action}`,
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    return errorResponse(error, 'Failed to update the return request');
  }
}
