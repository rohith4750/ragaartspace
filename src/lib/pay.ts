import { isPaid, orderNumber } from '@/lib/order-status';
import type { PaymentDetails } from '@/lib/orders';

// Runs in the browser: opens Razorpay's payment window and asks our server for the result.

const SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';

interface RazorpayResponse {
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayFailure {
  error?: { description?: string; reason?: string };
}

interface RazorpayInstance {
  open: () => void;
  on?: (event: 'payment.failed', handler: (response: RazorpayFailure) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

function loadRazorpay() {
  return new Promise<NonNullable<Window['Razorpay']>>((resolve, reject) => {
    if (window.Razorpay) return resolve(window.Razorpay);

    const fail = () =>
      reject(new Error('The payment window could not open. Please check your connection and try again.'));
    const script = document.createElement('script');
    script.src = SCRIPT_URL;
    script.onload = () => (window.Razorpay ? resolve(window.Razorpay) : fail());
    script.onerror = fail;
    document.body.appendChild(script);
  });
}

/** An order's latest status. The server checks with Razorpay before it answers. */
export async function fetchOrderStatus(orderId: string, token: string | null) {
  const query = token ? `?token=${encodeURIComponent(token)}` : '';
  const response = await fetch(`/api/orders/${orderId}${query}`);
  if (!response.ok) throw new Error('We could not check your order.');
  const { orderStatus, paymentStatus } = await response.json();
  return { orderStatus, isPaid: isPaid(paymentStatus) };
}

/**
 * - `paid`: our server has confirmed the payment.
 * - `unconfirmed`: Razorpay reported a payment, but we could not confirm it yet.
 * - `not-paid`: the window was closed without paying.
 */
export type PaymentOutcome = 'paid' | 'unconfirmed' | 'not-paid';

export async function payForOrder(
  orderId: string,
  token: string | null,
  payment: PaymentDetails
): Promise<PaymentOutcome> {
  const secondsLeft = Math.floor((new Date(payment.payBy).getTime() - Date.now()) / 1000);
  if (secondsLeft <= 0) throw new Error('The time to pay for this order has run out.');

  const Razorpay = await loadRazorpay();
  let lastFailureMessage = '';
  const response = await new Promise<RazorpayResponse | null>((resolve) => {
    const checkout = new Razorpay({
      key: payment.keyId,
      order_id: payment.razorpayOrderId,
      amount: payment.amountPaise,
      currency: 'INR',
      name: 'Raaga Artspace',
      description: `Order #${orderNumber(orderId)}`,
      prefill: {
        name: payment.customer.name,
        email: payment.customer.email,
        contact: payment.customer.phone,
      },
      theme: { color: '#a8231b' },
      timeout: secondsLeft,
      handler: resolve,
      modal: { confirm_close: true, ondismiss: () => resolve(null) },
    });
    checkout.on?.('payment.failed', (failure) => {
      lastFailureMessage =
        failure?.error?.description || 'Your payment failed. Please try another payment method.';
    });
    checkout.open();
  });

  if (response) return confirmPayment(orderId, response);
  // Closed. With UPI the money may still have been paid in the other app, so ask.
  const status = await fetchOrderStatus(orderId, token).catch(() => null);
  if (status?.isPaid) return 'paid';
  if (lastFailureMessage) throw new Error(lastFailureMessage);
  return 'not-paid';
}

async function confirmPayment(orderId: string, payment: RazorpayResponse): Promise<PaymentOutcome> {
  try {
    const response = await fetch(`/api/orders/${orderId}/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payment),
    });
    const result = await response.json();
    return result.isPaid ? 'paid' : 'unconfirmed';
  } catch {
    return 'unconfirmed';
  }
}
