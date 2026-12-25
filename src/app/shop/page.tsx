import type { Metadata } from 'next';
import { after, connection } from 'next/server';
import { releaseExpiredOrders } from '@/lib/orders';
import { prisma } from '@/lib/prisma';
import Shop from './Shop';

export const metadata: Metadata = {
  title: 'Shop | Raaga Artspace',
  description: 'Hand-painted Chitra Charm trays, Little Ganeshas, frames and paintings.',
};

export default async function ShopPage() {
  // Makes this page for every visit. If it is only made once, Next.js 16.2 keeps going back to
  // the address the visitor came in with. After opening a link to one category, "Shop"
  // would show that category again.
  await connection();
  const artworks = await prisma.artwork
    .findMany({ orderBy: { createdAt: 'desc' } })
    .catch((error) => {
      console.error('Error fetching the artworks:', error);
      return null;
    });
  // Put artworks from abandoned checkouts back on sale.
  after(() => releaseExpiredOrders());
  return <Shop artworks={artworks} />;
}
