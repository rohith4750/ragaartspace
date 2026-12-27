import { NextRequest, NextResponse } from 'next/server';
import { errorResponse } from '@/lib/api-error';
import { logAudit } from '@/lib/audit';
import { getAdminSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const CODE_REGEX = /^[A-Z0-9_-]{3,24}$/;

export async function GET() {
  try {
    if (!(await getAdminSession())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } });
    return NextResponse.json(coupons);
  } catch (error) {
    return errorResponse(error, 'Failed to load coupons');
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = (await request.json()) as Record<string, unknown>;
    const code = typeof body.code === 'string' ? body.code.trim().toUpperCase() : '';
    if (!CODE_REGEX.test(code)) {
      return NextResponse.json(
        { error: 'Coupon code must be 3–24 letters, numbers, hyphens, or underscores.' },
        { status: 400 }
      );
    }

    const discountType = body.discountType === 'flat' ? 'flat' : 'percent';
    const value = Number(body.value);
    if (!Number.isFinite(value) || value <= 0) {
      return NextResponse.json({ error: 'Discount value must be greater than 0.' }, { status: 400 });
    }
    if (discountType === 'percent' && value > 90) {
      return NextResponse.json({ error: 'Percent discount cannot exceed 90%.' }, { status: 400 });
    }

    const minOrderAmount = Math.max(0, Number(body.minOrderAmount) || 0);
    const maxUsesRaw = body.maxUses === '' || body.maxUses === null || body.maxUses === undefined ? null : Number(body.maxUses);
    if (maxUsesRaw !== null && (!Number.isInteger(maxUsesRaw) || maxUsesRaw < 1)) {
      return NextResponse.json({ error: 'Max uses must be a whole number of 1 or more.' }, { status: 400 });
    }

    const expiresAt =
      typeof body.expiresAt === 'string' && body.expiresAt.trim()
        ? new Date(body.expiresAt)
        : null;
    if (expiresAt && Number.isNaN(expiresAt.getTime())) {
      return NextResponse.json({ error: 'Invalid expiry date.' }, { status: 400 });
    }

    const existing = await prisma.coupon.findUnique({ where: { code } });
    if (existing) {
      return NextResponse.json({ error: 'That coupon code already exists.' }, { status: 409 });
    }

    const coupon = await prisma.coupon.create({
      data: {
        code,
        discountType,
        value,
        minOrderAmount,
        maxUses: maxUsesRaw,
        expiresAt,
        isActive: body.isActive !== false,
      },
    });

    await logAudit(session.user, {
      action: 'coupon.create',
      entityType: 'Coupon',
      entityId: coupon.id,
      summary: `Created coupon ${coupon.code} (${discountType === 'percent' ? `${value}%` : `₹${value}`} off)`,
    });

    return NextResponse.json(coupon, { status: 201 });
  } catch (error) {
    return errorResponse(error, 'Failed to create coupon');
  }
}
