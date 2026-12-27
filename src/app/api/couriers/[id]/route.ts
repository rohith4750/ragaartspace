import { NextRequest, NextResponse } from 'next/server';
import { errorResponse } from '@/lib/api-error';
import { logAudit } from '@/lib/audit';
import { getAdminSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const clean = (value: unknown, max = 300) => {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().slice(0, max);
  return trimmed || null;
};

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
    const existing = await prisma.courierPartner.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Courier not found' }, { status: 404 });
    }

    const body = (await request.json()) as Record<string, unknown>;
    const trackingUrlTemplate =
      body.trackingUrlTemplate === undefined ? existing.trackingUrlTemplate : clean(body.trackingUrlTemplate, 400);
    if (trackingUrlTemplate && !/^https?:\/\//i.test(trackingUrlTemplate)) {
      return NextResponse.json(
        { error: 'Tracking URL must start with https:// or http://.' },
        { status: 400 }
      );
    }

    const nextDefault = typeof body.isDefault === 'boolean' ? body.isDefault : existing.isDefault;
    const courier = await prisma.$transaction(async (tx) => {
      if (nextDefault) {
        await tx.courierPartner.updateMany({ where: { isDefault: true, id: { not: id } }, data: { isDefault: false } });
      }
      return tx.courierPartner.update({
        where: { id },
        data: {
          name: body.name === undefined ? undefined : clean(body.name, 80) ?? existing.name,
          code: body.code === undefined ? undefined : clean(body.code, 40)?.toLowerCase() ?? existing.code,
          trackingUrlTemplate,
          pickupAddress: body.pickupAddress === undefined ? undefined : clean(body.pickupAddress, 400),
          contactName: body.contactName === undefined ? undefined : clean(body.contactName, 100),
          contactPhone: body.contactPhone === undefined ? undefined : clean(body.contactPhone, 30),
          contactEmail: body.contactEmail === undefined ? undefined : clean(body.contactEmail, 150),
          accountId: body.accountId === undefined ? undefined : clean(body.accountId, 100),
          apiEnvKey: body.apiEnvKey === undefined ? undefined : clean(body.apiEnvKey, 60)?.toUpperCase() ?? null,
          codSupported: typeof body.codSupported === 'boolean' ? body.codSupported : undefined,
          isDefault: nextDefault,
          isActive: typeof body.isActive === 'boolean' ? body.isActive : undefined,
          notes: body.notes === undefined ? undefined : clean(body.notes, 600),
        },
      });
    });

    await logAudit(session.user, {
      action: 'courier.update',
      entityType: 'CourierPartner',
      entityId: courier.id,
      summary: `Updated courier ${courier.name}${courier.isDefault ? ' (default)' : ''}${courier.isActive ? '' : ' (paused)'}`,
    });

    return NextResponse.json(courier);
  } catch (error) {
    return errorResponse(error, 'Failed to update courier');
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { id } = await params;
    const existing = await prisma.courierPartner.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Courier not found' }, { status: 404 });
    }

    await prisma.courierPartner.delete({ where: { id } });

    await logAudit(session.user, {
      action: 'courier.delete',
      entityType: 'CourierPartner',
      entityId: id,
      summary: `Removed courier ${existing.name}`,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return errorResponse(error, 'Failed to delete courier');
  }
}
