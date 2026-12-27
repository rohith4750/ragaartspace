import { NextRequest, NextResponse } from 'next/server';
import { errorResponse } from '@/lib/api-error';
import { logAudit } from '@/lib/audit';
import { getAdminSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const cleanOptional = (value: unknown, max = 300) => {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().slice(0, max);
  return trimmed || null;
};

const cleanNonNegNumber = (value: unknown) => {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? num : null;
};

export async function GET() {
  try {
    if (!(await getAdminSession())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const settings = await prisma.shopSetting.findUnique({ where: { id: 'default' } });
    return NextResponse.json(
      settings ?? {
        id: 'default',
        legalName: process.env.SHOP_LEGAL_NAME || 'Raaga Artspace',
        address: process.env.SHOP_ADDRESS || null,
        state: process.env.SHOP_STATE || null,
        whatsapp: process.env.SHOP_WHATSAPP || null,
        gstin: process.env.SHOP_GSTIN || null,
        hsnCode: process.env.SHOP_HSN_CODE || null,
        gstRate: process.env.SHOP_GST_RATE ? Number(process.env.SHOP_GST_RATE) : null,
        announcementText: null,
        freeShippingAbove: null,
        shippingFee: 0,
      }
    );
  } catch (error) {
    return errorResponse(error, 'Failed to load shop settings');
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = (await request.json()) as Record<string, unknown>;
    const legalName = cleanOptional(body.legalName, 150) ?? 'Raaga Artspace';
    const shippingFee = cleanNonNegNumber(body.shippingFee) ?? 0;
    const gstRate = cleanNonNegNumber(body.gstRate);
    if (gstRate !== null && gstRate > 100) {
      return NextResponse.json({ error: 'GST rate must be between 0 and 100.' }, { status: 400 });
    }

    const data = {
      legalName,
      address: cleanOptional(body.address, 400),
      state: cleanOptional(body.state, 60),
      whatsapp: cleanOptional(body.whatsapp, 20),
      gstin: cleanOptional(body.gstin, 20),
      hsnCode: cleanOptional(body.hsnCode, 20),
      gstRate,
      announcementText: cleanOptional(body.announcementText, 240),
      freeShippingAbove: cleanNonNegNumber(body.freeShippingAbove),
      shippingFee,
    };

    const settings = await prisma.shopSetting.upsert({
      where: { id: 'default' },
      update: data,
      create: { id: 'default', ...data },
    });

    await logAudit(session.user, {
      action: 'settings.update',
      entityType: 'ShopSetting',
      entityId: 'default',
      summary: `Updated shop settings (${legalName})`,
    });

    return NextResponse.json(settings);
  } catch (error) {
    return errorResponse(error, 'Failed to save shop settings');
  }
}
