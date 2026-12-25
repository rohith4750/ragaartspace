import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { Package } from 'lucide-react';
import StatusBadge from '@/components/orders/StatusBadge';
import { authOptions } from '@/lib/auth';
import { formatDate } from '@/lib/dates';
import { formatRupees } from '@/lib/money';
import { ORDER_STATUS, orderNumber } from '@/lib/order-status';
import { prisma } from '@/lib/prisma';

export const metadata: Metadata = { title: 'My Orders | Raaga Artspace' };

export default async function MyOrdersPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect('/login?callbackUrl=/orders');

  const orders = await prisma.order.findMany({
    where: { userId: session.user.id, orderStatus: { not: ORDER_STATUS.EXPIRED } },
    include: { items: true },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div className="max-w-3xl mx-auto px-4 md:px-8 py-12 w-full flex-grow space-y-8">
      <h1 className="font-serif text-3xl text-brand-dark">My Orders</h1>

      {orders.length === 0 ? (
        <div className="bg-brand-card rounded-3xl border border-[#EAE3DB] p-10 text-center space-y-4">
          <Package className="w-10 h-10 text-brand-dark/40 mx-auto" />
          <p className="text-sm text-brand-dark/70">You have not ordered anything with this account yet.</p>
          <Link
            href="/"
            className="inline-block bg-brand-accent hover:bg-brand-accent-hover text-white text-xs font-bold tracking-widest uppercase px-8 py-3.5 rounded-full transition-colors"
          >
            Go to Gallery
          </Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {orders.map((order) => (
            <li key={order.id}>
              <Link
                href={`/orders/${order.id}`}
                className="block bg-brand-card rounded-2xl border border-[#EAE3DB] hover:border-brand-accent p-5 transition-colors space-y-4"
              >
                <span className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <span className="block font-serif text-lg text-brand-dark">#{orderNumber(order.id)}</span>
                    <span className="block text-xs text-brand-dark/60">{formatDate(order.createdAt)}</span>
                  </span>
                  <StatusBadge status={order.orderStatus} />
                </span>
                <span className="flex items-center justify-between gap-4">
                  <span className="flex items-center gap-3 min-w-0">
                    <img
                      src={order.items[0]?.imageUrl}
                      alt=""
                      className="w-14 h-14 rounded-lg object-cover border border-[#EAE3DB] flex-shrink-0"
                    />
                    <span className="text-sm text-brand-dark/80">
                      {order.items.map((item) => `${item.title} × ${item.quantity}`).join(', ')}
                    </span>
                  </span>
                  <span className="font-serif text-brand-dark whitespace-nowrap">{formatRupees(order.amount)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <p className="text-sm text-brand-dark/70">
        Ordered without logging in?{' '}
        <Link href="/orders/track" className="text-brand-accent font-semibold hover:underline">
          Find it with your order number
        </Link>
      </p>
    </div>
  );
}
