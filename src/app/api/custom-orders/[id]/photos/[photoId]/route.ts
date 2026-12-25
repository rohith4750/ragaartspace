import { NextRequest, NextResponse } from 'next/server';
import { errorResponse } from '@/lib/api-error';
import { getAdminSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

/** Admin only: a photo a customer sent with their request. */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; photoId: string }> }
) {
  try {
    if (!(await getAdminSession())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { id, photoId } = await params;
    const photo = await prisma.customOrderPhoto.findFirst({
      where: { id: photoId, customOrderId: id },
    });
    if (!photo) return NextResponse.json({ error: 'Photo not found' }, { status: 404 });

    return new NextResponse(photo.data, {
      headers: {
        'Content-Type': 'image/jpeg',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, max-age=3600',
      },
    });
  } catch (error) {
    return errorResponse(error, 'Failed to load the photo');
  }
}
