import { after, NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionOf } from '@/lib/auth';
import { MANAGERS } from '@/lib/roles';
import { readTextList } from '@/lib/form-input';
import { releaseExpiredOrders } from '@/lib/orders';
import { MAX_CHOICES, MAX_PRODUCT_PHOTOS } from '@/lib/shop';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const category = searchParams.get('category') || '';
    
    const where: any = {};
    
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } }
      ];
    }
    
    if (category && category !== 'All') {
      where.category = { equals: category, mode: 'insensitive' };
    }

    const artworks = await prisma.artwork.findMany({
      where,
      orderBy: { createdAt: 'desc' }
    });

    // Put artworks from abandoned checkouts back on sale.
    after(() => releaseExpiredOrders());

    return NextResponse.json(artworks);
  } catch (error: any) {
    console.error('Error fetching artworks:', error);
    return NextResponse.json({ error: 'Failed to fetch artworks' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!(await getSessionOf(MANAGERS))) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { title, description, price, category, imageUrl, stock, dimensions } = body;
    const { images, material, choices, boxContents } = body;

    if (!title || price === undefined || !category || !imageUrl || stock === undefined || !dimensions) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const parsedPrice = Number(price);
    const parsedStock = Number(stock);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 1) {
      return NextResponse.json({ error: 'Price must be at least ₹1' }, { status: 400 });
    }
    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
      return NextResponse.json({ error: 'Stock must be a whole number of 0 or more' }, { status: 400 });
    }

    const artwork = await prisma.artwork.create({
      data: {
        title,
        description: description || '',
        price: parsedPrice,
        category,
        imageUrl,
        images: readTextList(images, MAX_PRODUCT_PHOTOS - 1),
        stock: parsedStock,
        dimensions,
        material: material || '',
        choices: readTextList(choices, MAX_CHOICES),
        boxContents: boxContents || '',
      }
    });

    return NextResponse.json(artwork, { status: 201 });
  } catch (error: any) {
    console.error('Error creating artwork:', error);
    return NextResponse.json({ error: 'Failed to create artwork' }, { status: 500 });
  }
}
