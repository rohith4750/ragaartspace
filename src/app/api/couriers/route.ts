import { NextRequest, NextResponse } from 'next/server';
import { errorResponse } from '@/lib/api-error';
import { logAudit } from '@/lib/audit';
import { getAdminSession, getSessionOf } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { TEAM } from '@/lib/roles';

const clean = (value: unknown, max = 300) => {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().slice(0, max);
  return trimmed || null;
};

const isSafeUrlTemplate = (value: string | null) => {
  if (!value) return true;
  return /^https?:\/\//i.test(value);
};

export async function GET() {
  try {
    if (!(await getSessionOf(TEAM))) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const couriers = await prisma.courierPartner.findMany({
      orderBy: [{ isDefault: 'desc' }, { isActive: 'desc' }, { name: 'asc' }],
    });
    return NextResponse.json(couriers);
  } catch (error) {
    return errorResponse(error, 'Failed to load couriers');
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await request.json()) as Record<string, unknown>;
    const name = clean(body.name, 80);
    if (!name) {
      return NextResponse.json({ error: 'Courier name is required.' }, { status: 400 });
    }

    const trackingUrlTemplate = clean(body.trackingUrlTemplate, 400);
    if (!isSafeUrlTemplate(trackingUrlTemplate)) {
      return NextResponse.json(
        { error: 'Tracking URL must start with https:// or http://.' },
        { status: 400 }
      );
    }

    const existing = await prisma.courierPartner.findUnique({ where: { name } });
    if (existing) {
      return NextResponse.json({ error: 'A courier with this name is already onboarded.' }, { status: 409 });
    }

    const isDefault = body.isDefault === true;
    const courier = await prisma.$transaction(async (tx) => {
      if (isDefault) {
        await tx.courierPartner.updateMany({ where: { isDefault: true }, data: { isDefault: false } });
      }
      return tx.courierPartner.create({
        data: {
          name,
          code: (clean(body.code, 40) ?? name.toLowerCase().replace(/[^a-z0-9_-]/g, '')).toLowerCase() || 'custom',
          trackingUrlTemplate,
          pickupAddress: clean(body.pickupAddress, 400),
          contactName: clean(body.contactName, 100),
          contactPhone: clean(body.contactPhone, 30),
          contactEmail: clean(body.contactEmail, 150),
          accountId: clean(body.accountId, 100),
          apiEnvKey: clean(body.apiEnvKey, 60)?.toUpperCase() ?? null,
          codSupported: body.codSupported === true,
          isDefault,
          isActive: body.isActive !== false,
          notes: clean(body.notes, 600),
        },
      });
    });

    await logAudit(session.user, {
      action: 'courier.onboard',
      entityType: 'CourierPartner',
      entityId: courier.id,
      summary: `Onboarded courier ${courier.name}${courier.isDefault ? ' (default)' : ''}`,
    });

    return NextResponse.json(courier, { status: 201 });
  } catch (error) {
    return errorResponse(error, 'Failed to onboard courier');
  }
}
