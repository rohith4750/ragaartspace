import { NextRequest, NextResponse } from 'next/server';
import { errorResponse } from '@/lib/api-error';
import { getAdminSession } from '@/lib/auth';
import { updateCustomOrder } from '@/lib/custom-orders';
import { prisma } from '@/lib/prisma';

interface Context {
  params: Promise<{ id: string }>;
}

/** Admin only: change the status or the private note. */
export async function PUT(request: NextRequest, { params }: Context) {
  try {
    if (!(await getAdminSession())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { id } = await params;
    if (!(await prisma.customOrder.findUnique({ where: { id } }))) {
      return NextResponse.json({ error: 'Custom order not found' }, { status: 404 });
    }
    await updateCustomOrder(id, await request.json());
    return NextResponse.json({ success: true });
  } catch (error) {
    return errorResponse(error, 'Failed to update the custom order');
  }
}

/** Admin only: remove a request and its photos. */
export async function DELETE(request: NextRequest, { params }: Context) {
  try {
    if (!(await getAdminSession())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { id } = await params;
    const { count } = await prisma.customOrder.deleteMany({ where: { id } });
    if (count === 0) {
      return NextResponse.json({ error: 'Custom order not found' }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    return errorResponse(error, 'Failed to delete the custom order');
  }
}
