import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionOf } from '@/lib/auth';
import { MANAGERS } from '@/lib/roles';
import { readTextList } from '@/lib/form-input';
import { MAX_CHOICES, MAX_PRODUCT_PHOTOS } from '@/lib/shop';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const artwork = await prisma.artwork.findUnique({
      where: { id },
    });

    if (!artwork) {
      return NextResponse.json({ error: 'Artwork not found' }, { status: 404 });
    }

    return NextResponse.json(artwork);
  } catch (error: any) {
    console.error('Error fetching artwork details:', error);
    return NextResponse.json({ error: 'Failed to fetch artwork' }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!(await getSessionOf(MANAGERS))) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { title, description, price, category, imageUrl, stock, dimensions } = body;
    const { images, material, choices, boxContents } = body;

    const updatedData: any = {};
    if (title !== undefined) updatedData.title = title;
    if (description !== undefined) updatedData.description = description;
    if (price !== undefined) {
      const parsedPrice = Number(price);
      if (!Number.isFinite(parsedPrice) || parsedPrice < 1) {
        return NextResponse.json({ error: 'Price must be at least ₹1' }, { status: 400 });
      }
      updatedData.price = parsedPrice;
    }
    if (category !== undefined) updatedData.category = category;
    if (imageUrl !== undefined) updatedData.imageUrl = imageUrl;
    if (stock !== undefined) {
      const parsedStock = Number(stock);
      if (!Number.isInteger(parsedStock) || parsedStock < 0) {
        return NextResponse.json({ error: 'Stock must be a whole number of 0 or more' }, { status: 400 });
      }
      updatedData.stock = parsedStock;
    }
    if (dimensions !== undefined) updatedData.dimensions = dimensions;
    if (images !== undefined) updatedData.images = readTextList(images, MAX_PRODUCT_PHOTOS - 1);
    if (material !== undefined) updatedData.material = material;
    if (choices !== undefined) updatedData.choices = readTextList(choices, MAX_CHOICES);
    if (boxContents !== undefined) updatedData.boxContents = boxContents;

    const artwork = await prisma.artwork.update({
      where: { id },
      data: updatedData,
    });

    return NextResponse.json(artwork);
  } catch (error: any) {
    console.error('Error updating artwork:', error);
    return NextResponse.json({ error: 'Failed to update artwork' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!(await getSessionOf(MANAGERS))) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    await prisma.artwork.delete({
      where: { id },
    });

    return NextResponse.json({ message: 'Artwork deleted successfully' });
  } catch (error: any) {
    console.error('Error deleting artwork:', error);
    return NextResponse.json({ error: 'Failed to delete artwork' }, { status: 500 });
  }
}
