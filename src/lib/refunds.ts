import { after } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendRefundProcessedEmail } from '@/lib/mail';
import { toPaise, toRupees } from '@/lib/money';
import { isPaid, PAYMENT_STATUS, REFUND_STATUS } from '@/lib/order-status';
import { createRazorpayRefund, type RazorpayRefund } from '@/lib/razorpay';

const RAZORPAY_TO_OURS = {
  pending: REFUND_STATUS.PENDING,
  processed: REFUND_STATUS.PROCESSED,
  failed: REFUND_STATUS.FAILED,
} as const;

/**
 * Razorpay's webhook can report a refund as done before our own request for it
 * has returned, so nothing may move a finished refund back.
 */
const notYetProcessed = (refundId: string) => ({
  id: refundId,
  status: { not: REFUND_STATUS.PROCESSED },
});

/** Works out an order's payment status from its refunds. */
async function updatePaymentStatus(orderId: string) {
  const order = await prisma.order.findUniqueOrThrow({
    where: { id: orderId },
    include: { refunds: true },
  });
  if (!isPaid(order.paymentStatus)) return;

  const refunded = order.refunds
    .filter((refund) => refund.status === REFUND_STATUS.PROCESSED)
    .reduce((sum, refund) => sum + toPaise(refund.amount), 0);
  const isWaiting = order.refunds.some((refund) => refund.status !== REFUND_STATUS.PROCESSED);

  let paymentStatus = order.paymentStatus;
  if (refunded >= toPaise(order.amount)) paymentStatus = PAYMENT_STATUS.REFUNDED;
  else if (isWaiting) paymentStatus = PAYMENT_STATUS.REFUND_PENDING;
  else if (refunded > 0) paymentStatus = PAYMENT_STATUS.PARTIALLY_REFUNDED;

  await prisma.order.update({ where: { id: orderId }, data: { paymentStatus } });
}

/**
 * Sends a refund to Razorpay. It is safe to call again after a timeout or a
 * failure: the idempotency key stops the same refund from being paid twice.
 */
export async function sendRefund(refundId: string) {
  const refund = await prisma.refund.findUniqueOrThrow({
    where: { id: refundId },
    include: { order: true },
  });
  const isWithRazorpay = refund.razorpayRefundId && refund.status === REFUND_STATUS.PENDING;
  if (refund.status === REFUND_STATUS.PROCESSED || isWithRazorpay) return;
  if (!refund.order.razorpayPaymentId) return;

  try {
    const sent = await createRazorpayRefund({
      paymentId: refund.order.razorpayPaymentId,
      amountPaise: toPaise(refund.amount),
      refundId: refund.id,
      // Once Razorpay itself has failed a refund, trying again needs a new key.
      idempotencyKey: refund.razorpayRefundId ? `retry-${refund.razorpayRefundId}` : refund.id,
    });
    await saveRazorpayRefund(refund.id, sent);
  } catch (error) {
    console.error(`Refund ${refund.id} could not be sent`, error);
    await prisma.refund.updateMany({
      where: notYetProcessed(refund.id),
      data: {
        status: REFUND_STATUS.FAILED,
        failureReason: error instanceof Error ? error.message : 'Razorpay could not be reached.',
      },
    });
  }
  await updatePaymentStatus(refund.orderId);
}

async function saveRazorpayRefund(refundId: string, sent: RazorpayRefund) {
  const status = RAZORPAY_TO_OURS[sent.status] ?? REFUND_STATUS.PENDING;
  const { count } = await prisma.refund.updateMany({
    where: notYetProcessed(refundId),
    data: {
      razorpayRefundId: sent.id,
      status,
      processedAt: status === REFUND_STATUS.PROCESSED ? new Date() : null,
      failureReason: status === REFUND_STATUS.FAILED ? 'Razorpay could not complete the refund.' : null,
    },
  });
  if (count > 0 && status === REFUND_STATUS.PROCESSED) {
    const refund = await prisma.refund.findUnique({ where: { id: refundId }, include: { order: true } });
    if (refund) {
      after(() => sendRefundProcessedEmail(refund.order, refund.amount, refund.razorpayRefundId));
    }
  }
}

/** Records a refund update sent by Razorpay's webhook. */
export async function recordRefundUpdate(sent: RazorpayRefund) {
  const ourId = sent.notes && !Array.isArray(sent.notes) ? sent.notes.refundId : undefined;
  const known = await prisma.refund.findFirst({
    where: { OR: [{ razorpayRefundId: sent.id }, ...(ourId ? [{ id: ourId }] : [])] },
  });

  if (known) {
    // A late message about an earlier failed attempt must not undo a newer one.
    const isOldAttempt = known.razorpayRefundId !== null && known.razorpayRefundId !== sent.id;
    if (isOldAttempt || known.status === REFUND_STATUS.PROCESSED) return;
    await saveRazorpayRefund(known.id, sent);
    await updatePaymentStatus(known.orderId);
    return;
  }

  // Someone refunded this order from the Razorpay dashboard. Keep our records right.
  const order = await prisma.order.findUnique({ where: { razorpayPaymentId: sent.payment_id } });
  if (!order || sent.status !== 'processed') return;
  await prisma.refund.create({
    data: {
      orderId: order.id,
      amount: toRupees(sent.amount),
      reason: 'Refunded from the Razorpay dashboard',
      status: REFUND_STATUS.PROCESSED,
      razorpayRefundId: sent.id,
      processedAt: new Date(),
    },
  });
  await updatePaymentStatus(order.id);
}

/** For refunds paid back outside Razorpay, such as by bank transfer. */
export async function markRefundDone(refundId: string) {
  const { count } = await prisma.refund.updateMany({
    where: { id: refundId, status: { in: [REFUND_STATUS.MANUAL, REFUND_STATUS.FAILED] } },
    data: { status: REFUND_STATUS.PROCESSED, processedAt: new Date(), failureReason: null },
  });
  if (count === 0) return false;

  const refund = await prisma.refund.findUniqueOrThrow({ where: { id: refundId }, include: { order: true } });
  await updatePaymentStatus(refund.orderId);
  after(() => sendRefundProcessedEmail(refund.order, refund.amount, refund.razorpayRefundId));
  return true;
}
