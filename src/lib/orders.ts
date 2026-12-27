import { after } from 'next/server';
import { prisma } from '@/lib/prisma';
import { UserError } from '@/lib/api-error';
import { readEmail, readPhone, requiredText } from '@/lib/form-input';
import { issueInvoice } from '@/lib/invoice';
import {
  sendCancellationEmail,
  sendDeliveredEmail,
  sendOrderEmail,
  sendOutForDeliveryEmail,
  sendProcessingEmail,
  sendShippingEmail,
} from '@/lib/mail';
import { sumLines, toPaise, toRupees } from '@/lib/money';
import {
  CANCELLABLE_STATUSES,
  DISPATCHED_STATUSES,
  FULFILMENT_STATUSES,
  isPaid,
  ORDER_STATUS,
  PAYMENT_STATUS,
  REFUND_STATUS,
  UNPAID_STATUSES,
} from '@/lib/order-status';
import { INDIAN_STATES, lookupPincode, type IndianState } from '@/lib/pincode';
import {
  capturePayment,
  createRazorpayOrder,
  fetchOrderPayments,
  isPaymentSignatureValid,
  isRazorpayConfigured,
  RazorpayError,
} from '@/lib/razorpay';
import { sendRefund } from '@/lib/refunds';
import { isOffered, PAYMENT_WINDOW_MINUTES } from '@/lib/shop';
import { giveBackStock, takeStock } from '@/lib/stock';

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

// ---------------------------------------------------------------------------
// Checkout
// ---------------------------------------------------------------------------

interface CheckoutLine {
  artworkId: string;
  /** Null when the artwork has nothing to choose from. */
  finish: string | null;
  quantity: number;
}

/** Checks everything the browser sent. Prices are never read from it, only compared. */
function readCheckout(body: Record<string, unknown>) {
  const email = readEmail(body.email);
  const phone = readPhone(body.phone);

  const pincode = requiredText(body.pincode, 'PIN code', 10);
  const place = lookupPincode(pincode);
  if (!place.ok) throw new UserError(place.error);

  const state = requiredText(body.state, 'state', 60);
  if (!INDIAN_STATES.includes(state as IndianState)) {
    throw new UserError('Please choose your state from the list.');
  }

  const items: unknown[] = Array.isArray(body.items) ? body.items : [];
  if (items.length === 0) throw new UserError('Your bag is empty.');
  if (items.length > 50) throw new UserError('Your bag has too many items for one order.');
  const lines = items.map((item): CheckoutLine => {
    const { artworkId, finish, quantity } = (item ?? {}) as Record<string, unknown>;
    const isValid =
      typeof artworkId === 'string' &&
      (finish === null || typeof finish === 'string') &&
      Number.isInteger(quantity) &&
      (quantity as number) > 0;
    if (!isValid) throw new UserError('Something in your bag is not valid. Please add it again.');
    return { artworkId, finish: finish as string | null, quantity: quantity as number };
  });

  const street = requiredText(body.street, 'address', 400);
  const city = requiredText(body.city, 'city', 100);
  const source =
    typeof body.source === 'string'
      ? body.source.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 32) || null
      : null;
  return {
    customerName: requiredText(body.customerName, 'name', 100),
    email,
    phone,
    address: `${street}, ${city}, ${state} - ${pincode}`,
    state,
    pincode,
    source,
    lines,
    expectedTotal: Number(body.expectedTotal),
  };
}

/** Tells the checkout page to refresh the bag, with the latest prices and stock. */
async function bagChangedError(lines: CheckoutLine[]) {
  const artworks = await prisma.artwork.findMany({
    where: { id: { in: lines.map((line) => line.artworkId) } },
  });
  return new UserError(
    'The price or availability of something in your bag has changed. We have updated it, so please check your bag and try again.',
    409,
    { code: 'BAG_CHANGED', artworks }
  );
}

/** What the browser needs to open Razorpay's payment window. */
export function paymentDetails(order: {
  razorpayOrderId: string | null;
  amount: number;
  paymentDueAt: Date | null;
  customerName: string;
  email: string;
  phone: string;
}) {
  if (!order.razorpayOrderId || !order.paymentDueAt || !process.env.RAZORPAY_KEY_ID) return null;
  return {
    keyId: process.env.RAZORPAY_KEY_ID,
    razorpayOrderId: order.razorpayOrderId,
    amountPaise: toPaise(order.amount),
    payBy: order.paymentDueAt.toISOString(),
    customer: { name: order.customerName, email: order.email, phone: order.phone },
  };
}
export type PaymentDetails = NonNullable<ReturnType<typeof paymentDetails>>;

/** Creates an unpaid order, puts its paintings on hold and starts a Razorpay payment. */
export async function placeOrder(body: Record<string, unknown>, userId: string | null) {
  if (!isRazorpayConfigured()) {
    console.error('Checkout is off: set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to accept payments.');
    throw new UserError('Online payment is not available right now. Please try again later.', 503);
  }

  const { lines, expectedTotal, ...customer } = readCheckout(body);
  await closeEarlierAttempt(body.replaces);
  await releaseExpiredOrders({ force: true });

  const order = await prisma.$transaction(async (tx) => {
    const artworks = await tx.artwork.findMany({
      where: { id: { in: lines.map((line) => line.artworkId) } },
    });
    const items = lines.flatMap((line) => {
      const artwork = artworks.find(({ id }) => id === line.artworkId);
      if (!artwork || !isOffered(artwork, line.finish)) return [];
      return {
        artworkId: artwork.id,
        title: artwork.title,
        category: artwork.category,
        dimensions: artwork.dimensions,
        imageUrl: artwork.imageUrl,
        finish: line.finish,
        unitPrice: artwork.price,
        quantity: line.quantity,
      };
    });

    // Never charge an amount the customer has not seen.
    const amount = sumLines(items);
    if (toPaise(amount) < 100) {
      throw new UserError('Order amount must be at least ₹1.00.', 400);
    }
    const isAsExpected =
      items.length === lines.length && toPaise(amount) === toPaise(expectedTotal);
    if (!isAsExpected || !(await takeStock(tx, items))) return null;

    return tx.order.create({
      data: {
        ...customer,
        userId,
        amount,
        orderStatus: ORDER_STATUS.AWAITING_PAYMENT,
        paymentStatus: PAYMENT_STATUS.PENDING,
        paymentDueAt: new Date(Date.now() + PAYMENT_WINDOW_MINUTES * MINUTE),
        items: { create: items },
      },
    });
  });
  if (!order) throw await bagChangedError(lines);

  try {
    const { id: razorpayOrderId } = await createRazorpayOrder(toPaise(order.amount), order.id);
    return await prisma.order.update({ where: { id: order.id }, data: { razorpayOrderId } });
  } catch (error) {
    console.error('Razorpay could not start a payment', error);
    await closeUnpaidOrder(order.id, ORDER_STATUS.EXPIRED, 'The payment could not be started');
    const status = error instanceof RazorpayError && error.status === 401 ? 401 : 502;
    throw new UserError(
      'We could not start the payment, and you have not been charged. Please try again in a moment.',
      status
    );
  }
}

/**
 * When a customer goes back, changes something and checks out again, their first
 * attempt should not hold on to the stock or be paid for a second time.
 */
async function closeEarlierAttempt(replaces: unknown) {
  const { orderId, token } = (replaces ?? {}) as Record<string, unknown>;
  if (typeof orderId !== 'string' || typeof token !== 'string') return;

  const earlier = await prisma.order.findFirst({ where: { id: orderId, accessToken: token } });
  if (!earlier) return;
  if (await checkPayment(earlier.id)) {
    throw new UserError('Your earlier payment went through, so there is no need to pay again.', 409, {
      code: 'ALREADY_PAID',
      orderId: earlier.id,
      token: earlier.accessToken,
    });
  }
  // Cancelled, not expired: if an old payment request for it is still approved
  // later, the money is refunded instead of turning into a second order.
  const reason = 'Replaced by a newer checkout';
  if (await closeUnpaidOrder(earlier.id, ORDER_STATUS.CANCELLED, reason)) return;
  await prisma.order.updateMany({
    where: {
      id: earlier.id,
      orderStatus: ORDER_STATUS.EXPIRED,
      paymentStatus: PAYMENT_STATUS.PENDING,
    },
    data: { orderStatus: ORDER_STATUS.CANCELLED, cancelReason: reason },
  });
}

/** Closes an order nobody has paid for and puts its paintings back on sale. */
async function closeUnpaidOrder(orderId: string, orderStatus: string, reason: string) {
  return prisma.$transaction(async (tx) => {
    const { count } = await tx.order.updateMany({
      where: {
        id: orderId,
        orderStatus: ORDER_STATUS.AWAITING_PAYMENT,
        paymentStatus: PAYMENT_STATUS.PENDING,
      },
      data: { orderStatus, cancelledAt: new Date(), cancelReason: reason },
    });
    if (count === 0) return false;
    await giveBackStock(tx, await tx.orderItem.findMany({ where: { orderId } }));
    return true;
  });
}

let lastRelease = 0;

/**
 * Puts paintings back on sale when a checkout was never paid for. There is no
 * background job: this runs when people browse, at most once a minute, and
 * before every checkout.
 */
export async function releaseExpiredOrders({ force = false } = {}) {
  const now = Date.now();
  if (!force && now - lastRelease < MINUTE) return;
  lastRelease = now;

  const overdue = await prisma.order.findMany({
    where: { orderStatus: ORDER_STATUS.AWAITING_PAYMENT, paymentDueAt: { lt: new Date(now) } },
    orderBy: { paymentDueAt: 'asc' },
    take: 20,
  });

  await Promise.all(overdue.map(refreshUnpaidOrder));
}

/** Brings an unpaid order up to date: records a payment we missed, or lets it expire. */
export async function refreshUnpaidOrder(order: {
  id: string;
  orderStatus: string;
  paymentDueAt: Date | null;
}) {
  if (!UNPAID_STATUSES.includes(order.orderStatus)) return;
  const overdueBy = Date.now() - (order.paymentDueAt?.getTime() ?? 0);
  try {
    if (await checkPayment(order.id)) return;
  } catch (error) {
    // Razorpay can't be reached, so we don't know if it was paid. Keep the
    // paintings on hold, but not for longer than a day.
    console.error(`Could not check the payment for order ${order.id}`, error);
    if (overdueBy < DAY) return;
  }
  if (overdueBy > 0) {
    await closeUnpaidOrder(order.id, ORDER_STATUS.EXPIRED, 'Payment was not completed in time');
  }
}

// ---------------------------------------------------------------------------
// Payment
// ---------------------------------------------------------------------------

/**
 * Asks Razorpay whether an order has been paid and records it if so. The browser,
 * the webhook and the order page all end up here, in any order and any number of
 * times. Returns true if the order is paid.
 */
export async function checkPayment(orderId: string) {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) return false;
  if (isPaid(order.paymentStatus)) return true;
  if (!order.razorpayOrderId) return false;

  const payments = await fetchOrderPayments(order.razorpayOrderId);
  const payment =
    payments.find(({ status }) => status === 'captured') ??
    payments.find(({ status }) => status === 'authorized');
  if (!payment) return false;

  if (payment.amount !== toPaise(order.amount) || payment.currency !== 'INR') {
    console.error(`Payment ${payment.id} does not match the amount of order ${order.id}`);
    return false;
  }
  if (payment.status === 'authorized') await capturePayment(payment);

  await recordPayment(order.id, payment.id);
  return true;
}

/** Handles the result Razorpay's payment window gives the browser. */
export async function confirmPayment(orderId: string, paymentId: unknown, signature: unknown) {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  const isGenuine =
    order?.razorpayOrderId &&
    typeof paymentId === 'string' &&
    typeof signature === 'string' &&
    isPaymentSignatureValid(order.razorpayOrderId, paymentId, signature);
  if (!isGenuine) throw new UserError('We could not confirm this payment.', 400);

  return checkPayment(orderId);
}

/** Marks an order as paid. `razorpayPaymentId` is null when an admin does it by hand. */
export async function recordPayment(orderId: string, razorpayPaymentId: string | null) {
  const result = await prisma.$transaction(async (tx) => {
    // Only one caller can win this update, so nothing below ever happens twice.
    const { count } = await tx.order.updateMany({
      where: { id: orderId, paymentStatus: { in: [PAYMENT_STATUS.PENDING, 'Failed'] } },
      data: { paymentStatus: PAYMENT_STATUS.PAID, paidAt: new Date(), razorpayPaymentId },
    });
    if (count === 0) return null;

    const order = await tx.order.findUniqueOrThrow({
      where: { id: orderId },
      include: { items: true },
    });

    // The usual case: the paintings are still on hold for this order. If it had
    // already expired, try to take them again.
    const isOnHold = order.orderStatus === ORDER_STATUS.AWAITING_PAYMENT;
    const isBackInStock =
      order.orderStatus === ORDER_STATUS.EXPIRED && (await takeStock(tx, order.items));
    if (isOnHold || isBackInStock) {
      const confirmed = await tx.order.update({
        where: { id: orderId },
        data: { orderStatus: ORDER_STATUS.PENDING, cancelledAt: null, cancelReason: null },
        include: { items: true },
      });
      return { confirmed };
    }

    // The money arrived after the order was cancelled, or after the painting was
    // sold to someone else. Send it back.
    const isClosed =
      order.orderStatus === ORDER_STATUS.EXPIRED || order.orderStatus === ORDER_STATUS.CANCELLED;
    if (isClosed) {
      const cancelled = await tx.order.update({
        where: { id: orderId },
        data: {
          orderStatus: ORDER_STATUS.CANCELLED,
          paymentStatus: PAYMENT_STATUS.REFUND_PENDING,
          cancelReason:
            order.orderStatus === ORDER_STATUS.EXPIRED
              ? 'The payment arrived late and the artwork had already been sold'
              : order.cancelReason,
        },
        include: { items: true },
      });
      const refund = await tx.refund.create({
        data: {
          orderId,
          amount: order.amount,
          reason: 'Payment arrived after the order was closed',
          status: razorpayPaymentId ? REFUND_STATUS.PENDING : REFUND_STATUS.MANUAL,
        },
      });
      return { cancelled, refund };
    }
    return null;
  });

  if (result?.confirmed) {
    after(() => sendOrderEmail(result.confirmed));
  } else if (result?.cancelled) {
    after(async () => {
      await sendRefund(result.refund.id);
      await sendCancellationEmail(result.cancelled, result.cancelled.amount);
    });
  }
}

// ---------------------------------------------------------------------------
// Cancelling
// ---------------------------------------------------------------------------

/** Cancels an order that has not shipped, restocks it and refunds what was paid. */
export async function cancelOrder(orderId: string, reason: string) {
  const current = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
  if (!CANCELLABLE_STATUSES.includes(current.orderStatus)) {
    throw new UserError(`This order is ${current.orderStatus.toLowerCase()}, so it can no longer be cancelled.`, 409);
  }

  if (current.orderStatus === ORDER_STATUS.AWAITING_PAYMENT) {
    // They may have paid a moment ago, in which case it needs a refund as well.
    const wasPaid = current.razorpayOrderId ? await checkPayment(orderId) : false;
    if (!wasPaid && (await closeUnpaidOrder(orderId, ORDER_STATUS.CANCELLED, reason))) return;
  }

  const { order, refund } = await prisma.$transaction(async (tx) => {
    // Fails if the studio shipped the order in the meantime.
    const { count } = await tx.order.updateMany({
      where: {
        id: orderId,
        orderStatus: { in: [ORDER_STATUS.PENDING, ORDER_STATUS.PROCESSING] },
      },
      data: { orderStatus: ORDER_STATUS.CANCELLED, cancelledAt: new Date(), cancelReason: reason },
    });
    if (count === 0) throw new UserError('This order can no longer be cancelled.', 409);

    const order = await tx.order.findUniqueOrThrow({
      where: { id: orderId },
      include: { items: true, refunds: true },
    });
    await giveBackStock(tx, order.items);

    const alreadyRefunded = order.refunds.reduce((sum, { amount }) => sum + toPaise(amount), 0);
    const owed = toRupees(toPaise(order.amount) - alreadyRefunded);
    if (!isPaid(order.paymentStatus) || owed <= 0) return { order, refund: null };

    const refund = await tx.refund.create({
      data: {
        orderId,
        amount: owed,
        reason: `Order cancelled: ${reason}`,
        status: order.razorpayPaymentId ? REFUND_STATUS.PENDING : REFUND_STATUS.MANUAL,
      },
    });
    await tx.order.update({
      where: { id: orderId },
      data: { paymentStatus: PAYMENT_STATUS.REFUND_PENDING },
    });
    return { order, refund };
  });

  if (refund) await sendRefund(refund.id);
  after(() => sendCancellationEmail(order, refund?.amount ?? 0));
}

// ---------------------------------------------------------------------------
// Packing and shipping
// ---------------------------------------------------------------------------

export interface FulfilmentUpdate {
  orderStatus?: string;
  shipmentStatus?: string;
  courierPartner?: string;
  trackingId?: string;
}

const SHIPMENT_STATUSES = ['Shipped', 'In Transit', 'Out For Delivery', 'Delivered', 'Failed'];

/** Moves a paid order along, from the Orders or the Shipments page. */
export async function updateFulfilment(orderId: string, update: FulfilmentUpdate) {
  const order = await prisma.order.findUniqueOrThrow({
    where: { id: orderId },
    include: { shipments: true },
  });

  if (update.shipmentStatus && !SHIPMENT_STATUSES.includes(update.shipmentStatus)) {
    throw new UserError('Unknown shipment status.');
  }
  let nextStatus = update.orderStatus;
  if (!nextStatus && update.shipmentStatus) {
    nextStatus =
      update.shipmentStatus === 'Delivered' ? ORDER_STATUS.DELIVERED : ORDER_STATUS.SHIPPED;
  }
  if (!nextStatus || !FULFILMENT_STATUSES.includes(nextStatus)) {
    throw new UserError('Unknown order status.');
  }
  if (!FULFILMENT_STATUSES.includes(order.orderStatus)) {
    throw new UserError(`This order is ${order.orderStatus.toLowerCase()}, so its status can't be changed.`, 409);
  }
  if (!isPaid(order.paymentStatus)) {
    throw new UserError('This order has not been paid for yet.', 409);
  }
  if (order.paymentStatus === PAYMENT_STATUS.REFUNDED) {
    throw new UserError('This order has been fully refunded.', 409);
  }

  const shipment = order.shipments[0];
  const isDispatched = DISPATCHED_STATUSES.includes(nextStatus);
  const wasDispatched = DISPATCHED_STATUSES.includes(order.orderStatus);
  const isDelivered = nextStatus === ORDER_STATUS.DELIVERED;
  const courierPartner = (update.courierPartner ?? shipment?.courierPartner ?? '').trim();
  const trackingId = (update.trackingId ?? shipment?.trackingId ?? '').trim();
  if (isDispatched && (!courierPartner || !trackingId)) {
    throw new UserError('Please enter the courier and the tracking ID.');
  }

  const updated = await prisma.$transaction(async (tx) => {
    const { count } = await tx.order.updateMany({
      where: { id: orderId, orderStatus: order.orderStatus },
      data: {
        orderStatus: nextStatus,
        deliveredAt: isDelivered ? (order.deliveredAt ?? new Date()) : null,
      },
    });
    // For example, the customer cancelled while this page was open.
    if (count === 0) {
      throw new UserError('This order has just changed. Please refresh and try again.', 409);
    }

    if (isDispatched) {
      let currentStatus = update.shipmentStatus ?? shipment?.currentStatus ?? 'Shipped';
      if (isDelivered) currentStatus = 'Delivered';
      else if (currentStatus === 'Delivered') currentStatus = 'Shipped';

      const data = {
        courierPartner,
        trackingId,
        currentStatus,
        shippedAt: shipment?.shippedAt ?? new Date(),
        deliveredAt: isDelivered ? (shipment?.deliveredAt ?? new Date()) : null,
      };
      if (shipment) await tx.shipment.update({ where: { id: shipment.id }, data });
      else await tx.shipment.create({ data: { orderId, ...data } });
      if (!wasDispatched) await issueInvoice(tx, orderId);
    } else {
      // Moved back because "Shipped" was chosen by mistake.
      await tx.shipment.deleteMany({ where: { orderId } });
    }

    return tx.order.findUniqueOrThrow({
      where: { id: orderId },
      include: { items: true, shipments: true },
    });
  });

  if (nextStatus === ORDER_STATUS.PROCESSING && order.orderStatus !== ORDER_STATUS.PROCESSING) {
    after(() => sendProcessingEmail(updated));
  } else if (nextStatus === ORDER_STATUS.SHIPPED && !wasDispatched) {
    after(() => sendShippingEmail(updated, updated.shipments[0]));
  } else if (
    nextStatus === ORDER_STATUS.SHIPPED &&
    updated.shipments[0]?.currentStatus === 'Out For Delivery' &&
    shipment?.currentStatus !== 'Out For Delivery'
  ) {
    after(() => sendOutForDeliveryEmail(updated, updated.shipments[0]));
  } else if (isDelivered && order.orderStatus !== ORDER_STATUS.DELIVERED) {
    after(() => sendDeliveredEmail(updated));
  }
}

// ---------------------------------------------------------------------------
// Finding an order
// ---------------------------------------------------------------------------

/** Finds an order from the number and email address a guest types in. */
export async function findGuestOrder(number: unknown, email: unknown) {
  const code = typeof number === 'string' ? number.trim().replace(/^#/, '').toLowerCase() : '';
  const address = typeof email === 'string' ? email.trim().toLowerCase() : '';
  // The short 8-character number from our emails, or the full id.
  if (!/^[0-9a-f]{8}(-[0-9a-f-]{27})?$/.test(code) || !address) return null;

  const matches = await prisma.order.findMany({ where: { id: { startsWith: code } }, take: 10 });
  return matches.find((order) => order.email.toLowerCase() === address) ?? null;
}
