import { NextRequest, NextResponse } from 'next/server';
import { errorResponse } from '@/lib/api-error';
import { getSessionOf } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { MANAGERS } from '@/lib/roles';

/** Manager/Admin only: funnel events & traffic sources for the Overview dashboard. */
export async function GET(request: NextRequest) {
  try {
    if (!(await getSessionOf(MANAGERS))) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const daysParam = Number(request.nextUrl.searchParams.get('days') ?? '30');
    const since =
      Number.isFinite(daysParam) && daysParam > 0
        ? new Date(Date.now() - daysParam * 24 * 60 * 60 * 1000)
        : null;

    const events = await prisma.analyticsEvent.findMany({
      where: since ? { createdAt: { gte: since } } : undefined,
      select: { type: true, artworkId: true, source: true },
      take: 25_000,
    });

    let views = 0;
    let addToCart = 0;
    const viewsByArtwork: Record<string, number> = {};
    const cartsByArtwork: Record<string, number> = {};
    const viewsBySource: Record<string, number> = {};

    for (const ev of events) {
      if (ev.type === 'view') {
        views += 1;
        if (ev.artworkId) viewsByArtwork[ev.artworkId] = (viewsByArtwork[ev.artworkId] ?? 0) + 1;
        const src = ev.source || 'direct';
        viewsBySource[src] = (viewsBySource[src] ?? 0) + 1;
      } else if (ev.type === 'add_to_cart') {
        addToCart += 1;
        if (ev.artworkId) cartsByArtwork[ev.artworkId] = (cartsByArtwork[ev.artworkId] ?? 0) + 1;
      }
    }

    return NextResponse.json({
      views,
      addToCart,
      viewsByArtwork,
      cartsByArtwork,
      viewsBySource,
    });
  } catch (error) {
    return errorResponse(error, 'Failed to fetch growth analytics');
  }
}
