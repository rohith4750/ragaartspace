import type { Metadata } from 'next';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import MuiLink from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import StatusBadge from '@/components/orders/StatusBadge';
import Empty from '@/components/ui/Empty';
import NextLink from '@/components/ui/NextLink';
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
            <Button component={NextLink} href="/shop" variant="contained">
              Go to the shop
            </Button>
          </Empty>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2 md:gap-4">
            {orders.map((order) => (
              <li key={order.id} className="min-w-0">
                <Card sx={{ height: '100%' }}>
                  <CardActionArea
                    component={NextLink}
                    href={`/orders/${order.id}`}
                    className="flex h-full items-center justify-start gap-4 p-3"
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
                        <Typography component="span" color="textSecondary">{formatDate(order.createdAt)}</Typography>
                        <span className="font-bold">{formatRupees(order.amount)}</span>
                      </span>
                    </span>
                  </CardActionArea>
                </Card>
              </li>
            ))}
          </ul>
        )}

        <p className="mt-5">
          Ordered without logging in?{' '}
          <MuiLink component={NextLink} href="/orders/track" sx={{ fontWeight: 600 }}>
            Find it with your order number
          </MuiLink>
        </p>
      </div>
    </>
  );
}
