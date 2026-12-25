import type { Prisma } from '@prisma/client';
import { redirect } from 'next/navigation';
import { getOrderAccess } from '@/lib/order-access';
import { orderNumber } from '@/lib/order-status';
import { refreshUnpaidOrder } from '@/lib/orders';
import { prisma } from '@/lib/prisma';

const everything = {
  items: true,
  shipments: true,
  refunds: { orderBy: { createdAt: 'asc' } },
  returnRequests: { include: { items: true }, orderBy: { createdAt: 'asc' } },
  invoice: true,
} satisfies Prisma.OrderInclude;

export type FullOrder = Prisma.OrderGetPayload<{ include: typeof everything }>;

/** Loads an order for its own pages. Anyone without access is sent to the tracking page. */
export async function loadOrder(id: string, token: unknown): Promise<FullOrder> {
  const order = await prisma.order.findUnique({ where: { id } });
  if (!order || !(await getOrderAccess(order, token)).isAllowed) {
    redirect(`/orders/track?order=${encodeURIComponent(orderNumber(id))}`);
  }
  await refreshUnpaidOrder(order);
  return prisma.order.findUniqueOrThrow({ where: { id }, include: everything });
}
