import { ORDER_STATUS } from '@/lib/order-status';
import type { PaymentDetails } from '@/lib/orders';
import { fetchOrderStatus } from '@/lib/pay';

const STORAGE_KEY = 'raaga-pending-order';

interface StartedOrder {
  orderId: string;
  token: string;
  payment: PaymentDetails;
  /** The details and bag it was made from, to notice when something changes. */
  contents: string;
}

/** The server refused the checkout. `details` can include the latest prices or an earlier order. */
export class CheckoutError extends Error {
  constructor(readonly details: Record<string, unknown>) {
    super(String(details.error ?? 'Something went wrong. Please try again.'));
  }
}

function readEarlierOrder(): StartedOrder | null {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null');
  } catch {
    return null;
  }
}

export function forgetStartedOrder() {
  sessionStorage.removeItem(STORAGE_KEY);
}

async function canStillBePaid({ orderId, token, payment }: StartedOrder) {
  const minutesLeft = (new Date(payment.payBy).getTime() - Date.now()) / 60_000;
  if (minutesLeft < 2) return false;
  const status = await fetchOrderStatus(orderId, token).catch(() => null);
  return status?.orderStatus === ORDER_STATUS.AWAITING_PAYMENT;
}

/**
 * Creates the order to pay for. If the customer closed the payment window and
 * tries again without changing anything, this reuses the order they already have.
 */
export async function startOrder(details: Record<string, unknown>): Promise<StartedOrder> {
  const contents = JSON.stringify(details);
  const earlier = readEarlierOrder();
  if (earlier?.contents === contents && (await canStillBePaid(earlier))) return earlier;

  const response = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...details,
      replaces: earlier && { orderId: earlier.orderId, token: earlier.token },
    }),
  });
  const result = await response.json();
  if (!response.ok) throw new CheckoutError(result);

  const started = { ...result, contents };
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(started));
  return started;
}
