import { NextResponse } from 'next/server';
import { errorResponse } from '@/lib/api-error';
import { getAdminSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

/** Admin only: newest 250 audit log entries. */
export async function GET() {
  try {
    if (!(await getAdminSession())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const logs = await prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 250,
    });
    return NextResponse.json(logs);
  } catch (error) {
    return errorResponse(error, 'Failed to load audit log');
  }
}
