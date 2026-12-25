import { after } from 'next/server';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { UserError } from '@/lib/api-error';
import { sendNewReturnEmail, sendReturnUpdateEmail } from '@/lib/mail';
import { formatRupees, sumLines } from '@/lib/money';
import { ORDER_STATUS, PAYMENT_STATUS, REFUND_STATUS, RETURN_STATUS } from '@/lib/order-status';
import { sendRefund } from '@/lib/refunds';
import { RETURN_REASONS, RETURN_WINDOW_DAYS } from '@/lib/shop';
import { giveBackStock } from '@/lib/stock';

/** The last moment a return can be requested, or null if the order can't be returned. */
export function returnDeadline(order: { orderStatus: string; deliveredAt: Date | null }) {
  if (order.orderStatus !== ORDER_STATUS.DELIVERED || !order.deliveredAt) return null;
  const deadline = new Date(order.deliveredAt);
  deadline.setDate(deadline.getDate() + RETURN_WINDOW_DAYS);
  return deadline;
}

interface OrderForReturns {
  items: { id: string; quantity: number }[];
  returnRequests: { status: string; items: { orderItemId: string; quantity: number }[] }[];
}

/** How many of each order item can still be returned, by order item id. */
export function returnableQuantities(order: OrderForReturns) {
  const requested = order.returnRequests
    .filter((request) => request.status !== RETURN_STATUS.REJECTED)
    .flatMap((request) => request.items);

  return new Map(
    order.items.map((item) => {
      const used = requested
        .filter(({ orderItemId }) => orderItemId === item.id)
        .reduce((sum, { quantity }) => sum + quantity, 0);
      return [item.id, item.quantity - used];
    })
  );
}

const withReturns = {
  items: true,
  returnRequests: { include: { items: true } },
} satisfies Prisma.OrderInclude;

/** A customer asks to send back some or all of a delivered order. */
export async function requestReturn(orderId: string, body: Record<string, unknown>) {
  const reason = RETURN_REASONS.find((option) => option === body.reason);
  if (!reason) throw new UserError('Please choose a reason for the return.');
  const details = typeof body.details === 'string' ? body.details.trim().slice(0, 1000) : '';

  const lines = (Array.isArray(body.items) ? body.items : []) as Record<string, unknown>[];
  if (lines.length === 0) throw new UserError('Please choose what you would like to return.');

  const order = await prisma.$transaction(async (tx) => {
    // Lock the order, so sending the form twice can't return the same item twice.
    await tx.$queryRaw`SELECT "id" FROM "Order" WHERE "id" = ${orderId} FOR UPDATE`;
    const order = await tx.order.findUniqueOrThrow({ where: { id: orderId }, include: withReturns });

    const deadline = returnDeadline(order);
    if (!deadline) throw new UserError('Only delivered orders can be returned.', 409);
    if (deadline < new Date()) throw new UserError('The return period for this order has ended.', 409);

    const available = returnableQuantities(order);
    const items = lines.map((line) => {
      const orderItemId = String(line?.orderItemId);
      const quantity = line?.quantity;
      const left = available.get(orderItemId) ?? 0;
      if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity < 1 || quantity > left) {
        throw new UserError('Some of these items can no longer be returned. Please refresh the page.', 409);
      }
      available.set(orderItemId, left - quantity);
      return { orderItemId, quantity };
    });

    await tx.returnRequest.create({
      data: { orderId, reason, details: details || null, items: { create: items } },
    });
    return order;
  });

  after(() => sendNewReturnEmail(order, reason));
}

/** The studio accepts or turns down a return request. */
export async function answerReturn(returnId: string, isApproved: boolean, note: string) {
  if (!isApproved && !note) {
    throw new UserError('Please write a short reason, so the customer knows why.');
  }

  const { count } = await prisma.returnRequest.updateMany({
    where: { id: returnId, status: RETURN_STATUS.REQUESTED },
    data: {
      status: isApproved ? RETURN_STATUS.APPROVED : RETURN_STATUS.REJECTED,
      adminNote: note || null,
      resolvedAt: isApproved ? null : new Date(),
    },
  });
  if (count === 0) throw new UserError('This request has already been answered.', 409);

  const { order } = await prisma.returnRequest.findUniqueOrThrow({
    where: { id: returnId },
    include: { order: true },
  });
  const headline = isApproved
    ? 'Your return has been approved. Please send the items back in their original packaging. We will refund you once they reach us.'
    : 'We are sorry, but we could not accept your return request.';
  after(() => sendReturnUpdateEmail(order, { headline, note }));
}

/** The items are back at the studio: refund the customer, and restock if they can be sold again. */
export async function completeReturn(returnId: string, shouldRestock: boolean) {
  const { order, refund } = await prisma.$transaction(async (tx) => {
    const { count } = await tx.returnRequest.updateMany({
      where: { id: returnId, status: RETURN_STATUS.APPROVED },
      data: { status: RETURN_STATUS.COMPLETED, resolvedAt: new Date() },
    });
    if (count === 0) throw new UserError('Only an approved return can be completed.', 409);

    const { orderId, items } = await tx.returnRequest.findUniqueOrThrow({
      where: { id: returnId },
      include: { items: { include: { orderItem: true } } },
    });
    const returned = items.map(({ orderItem, quantity }) => ({ ...orderItem, quantity }));
    if (shouldRestock) await giveBackStock(tx, returned);

    const order = await tx.order.findUniqueOrThrow({ where: { id: orderId }, include: withReturns });
    const completed = order.returnRequests.filter(({ status }) => status === RETURN_STATUS.COMPLETED);
    const left = returnableQuantities({ items: order.items, returnRequests: completed });
    const isEverythingBack = [...left.values()].every((quantity) => quantity === 0);

    await tx.order.update({
      where: { id: orderId },
      data: {
        paymentStatus: PAYMENT_STATUS.REFUND_PENDING,
        ...(isEverythingBack && { orderStatus: ORDER_STATUS.RETURNED }),
      },
    });
    const refund = await tx.refund.create({
      data: {
        orderId,
        returnRequestId: returnId,
        amount: sumLines(returned),
        reason: 'Items returned',
        status: order.razorpayPaymentId ? REFUND_STATUS.PENDING : REFUND_STATUS.MANUAL,
      },
    });
    return { order, refund };
  });

  await sendRefund(refund.id);
  after(() =>
    sendReturnUpdateEmail(order, {
      headline: `We have received your return. Your refund of ${formatRupees(refund.amount)} is on its way. Banks usually take 5 to 7 working days to show it.`,
    })
  );
}
