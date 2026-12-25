import { toPaise, toRupees } from '@/lib/money';

// Every status used for orders, payments, refunds, returns and custom orders. They are stored
// as plain text in the database.

export const ORDER_STATUS = {
  /** Paintings are on hold, nothing has been paid. */
  AWAITING_PAYMENT: 'Awaiting Payment',
  /** Paid, waiting for the studio to start. */
  PENDING: 'Pending',
  PROCESSING: 'Processing',
  SHIPPED: 'Shipped',
  DELIVERED: 'Delivered',
  /** Everything in the order came back. */
  RETURNED: 'Returned',
  CANCELLED: 'Cancelled',
  /** Never paid, so the paintings went back on sale. */
  EXPIRED: 'Expired',
} as const;

export const PAYMENT_STATUS = {
  PENDING: 'Pending',
  PAID: 'Paid',
  REFUND_PENDING: 'Refund Pending',
  PARTIALLY_REFUNDED: 'Partially Refunded',
  REFUNDED: 'Refunded',
} as const;

export const REFUND_STATUS = {
  PENDING: 'Pending',
  PROCESSED: 'Processed',
  FAILED: 'Failed',
  /** Not paid through Razorpay, so the money has to be sent back by hand. */
  MANUAL: 'Manual',
} as const;

export const RETURN_STATUS = {
  REQUESTED: 'Requested',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  /** The items are back and the refund has been started. */
  COMPLETED: 'Completed',
} as const;

/** Requests from the custom order page. The studio moves them along by hand. */
export const CUSTOM_ORDER_STATUS = {
  NEW: 'New',
  IN_PROGRESS: 'In Progress',
  DONE: 'Done',
  DECLINED: 'Declined',
} as const;

/** The steps a paid order moves through, in order. */
export const FULFILMENT_STATUSES: string[] = [
  ORDER_STATUS.PENDING,
  ORDER_STATUS.PROCESSING,
  ORDER_STATUS.SHIPPED,
  ORDER_STATUS.DELIVERED,
];

/** Checkouts nobody has paid for. They are not counted as sales. */
export const UNPAID_STATUSES: string[] = [ORDER_STATUS.AWAITING_PAYMENT, ORDER_STATUS.EXPIRED];

/** An order can be cancelled until it ships. */
export const CANCELLABLE_STATUSES: string[] = [
  ORDER_STATUS.AWAITING_PAYMENT,
  ORDER_STATUS.PENDING,
  ORDER_STATUS.PROCESSING,
];

/** Statuses in which the parcel has left the studio. */
export const DISPATCHED_STATUSES: string[] = [
  ORDER_STATUS.SHIPPED,
  ORDER_STATUS.DELIVERED,
  ORDER_STATUS.RETURNED,
];

const PAID_STATUSES: string[] = [
  PAYMENT_STATUS.PAID,
  PAYMENT_STATUS.REFUND_PENDING,
  PAYMENT_STATUS.PARTIALLY_REFUNDED,
  PAYMENT_STATUS.REFUNDED,
  // Orders placed before real payments were added.
  'Success',
];

/** True once money has been received, even if some of it was refunded later. */
export function isPaid(paymentStatus: string) {
  return PAID_STATUSES.includes(paymentStatus);
}

/** What the shop keeps from an order: the amount paid minus refunds, even ones still on their way. */
export function netRevenue(order: {
  amount: number;
  paymentStatus: string;
  refunds: { amount: number }[];
}) {
  if (!isPaid(order.paymentStatus)) return 0;
  const refunded = order.refunds.reduce((sum, refund) => sum + toPaise(refund.amount), 0);
  return toRupees(toPaise(order.amount) - refunded);
}

/** The short order number shown to customers, such as 3F9A1C20. */
export function orderNumber(orderId: string) {
  return orderId.slice(0, 8).toUpperCase();
}
