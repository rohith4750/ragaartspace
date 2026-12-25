import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import StatusBadge from '@/components/orders/StatusBadge';
import Empty from '@/components/ui/Empty';
import PageHeader from '@/components/ui/PageHeader';
import Photo from '@/components/ui/Photo';
import { authOptions } from '@/lib/auth';
import { formatDate } from '@/lib/dates';
import { formatRupees } from '@/lib/money';
import { ORDER_STATUS, orderNumber } from '@/lib/order-status';
import { prisma } from '@/lib/prisma';

export const metadata: Metadata = { title: 'My orders | Raaga Artspace' };

export default async function MyOrdersPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect('/login?callbackUrl=/orders');

  const orders = await prisma.order.findMany({
    where: { userId: session.user.id, orderStatus: { not: ORDER_STATUS.EXPIRED } },
    include: { items: true },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <>
      <PageHeader title="My orders" color="bg-sky" muggu={16} />
      <div className="wrap flex-1 py-5 lg:py-8">
        {orders.length === 0 ? (
          <Empty title="No orders yet" text="You have not ordered anything with this account." muggu={3}>
            <Link href="/shop" className="btn btn-red">
              Go to the shop
            </Link>
          </Empty>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2 md:gap-4">
            {orders.map((order) => (
              <li key={order.id} className="min-w-0">
                <Link
                  href={`/orders/${order.id}`}
                  className="card flex h-full items-center gap-4 p-3 transition-colors hover:border-kumkum"
                >
                  {order.items.length > 0 && (
                    <Photo
                      src={order.items[0].imageUrl}
                      alt=""
                      sizes="6rem"
                      className="h-24 w-20 shrink-0 rounded-2xl bg-rice object-cover"
                    />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                      <span className="font-bold">#{orderNumber(order.id)}</span>
                      <StatusBadge status={order.orderStatus} />
                    </span>
                    <span className="mt-0.5 line-clamp-2 leading-snug">
                      {order.items.map((item) => `${item.title} × ${item.quantity}`).join(', ')}
                    </span>
                    <span className="mt-1 flex justify-between gap-3">
                      <span className="text-ink/75">{formatDate(order.createdAt)}</span>
                      <span className="font-bold">{formatRupees(order.amount)}</span>
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}

        <p className="mt-5">
          Ordered without logging in?{' '}
          <Link href="/orders/track" className="link">
            Find it with your order number
          </Link>
        </p>
      </div>
    </>
  );
}
