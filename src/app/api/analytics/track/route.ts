import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

const ALLOWED_TYPES = new Set(['view', 'add_to_cart']);
const WINDOW_MS = 60 * 1000;

/** Lightweight public endpoint recording product views and add-to-cart clicks. */
export async function POST(request: NextRequest) {
  try {
    const limit = checkRateLimit(`track-ev:${getClientIp(request)}`, 60, WINDOW_MS);
    if (!limit.allowed) {
      return NextResponse.json({ ok: false }, { status: 429 });
    }

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const type = typeof body?.type === 'string' ? body.type : '';
    if (!ALLOWED_TYPES.has(type)) {
      return NextResponse.json({ error: 'Invalid event type' }, { status: 400 });
    }

    const artworkId =
      typeof body?.artworkId === 'string' && body.artworkId.length <= 64 ? body.artworkId : null;
    const source =
      typeof body?.source === 'string'
        ? body.source.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 32) || 'direct'
        : 'direct';

    await prisma.analyticsEvent.create({ data: { type, artworkId, source } });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    console.error('Analytics track failed:', error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
