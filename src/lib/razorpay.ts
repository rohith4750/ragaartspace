import crypto from 'crypto';

// Server-side calls to Razorpay. Docs: https://razorpay.com/docs/api/

const API_URL = 'https://api.razorpay.com/v1';

export interface RazorpayPayment {
  id: string;
  order_id: string | null;
  amount: number; // paise
  currency: string;
  status: 'created' | 'authorized' | 'captured' | 'refunded' | 'failed';
  method?: string;
  fee?: number; // paise
  tax?: number; // paise
  email?: string;
  contact?: string;
  bank?: string | null;
  wallet?: string | null;
  vpa?: string | null;
  card?: { network?: string; last4?: string; type?: string } | null;
  error_description?: string | null;
  created_at?: number;
}

export interface RazorpayRefund {
  id: string;
  payment_id: string;
  amount: number; // paise
  status: 'pending' | 'processed' | 'failed';
  // Razorpay sends an empty list when there are no notes.
  notes?: Record<string, string> | unknown[];
}

export class RazorpayError extends Error {
  constructor(
    message: string,
    readonly status?: number
  ) {
    super(message);
  }
}

export function isRazorpayConfigured() {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

async function request<T>(
  method: 'GET' | 'POST',
  path: string,
  body?: object,
  headers?: Record<string, string>
): Promise<T> {
  if (!isRazorpayConfigured()) {
    throw new RazorpayError('RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are not set.');
  }
  const credentials = Buffer.from(
    `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`
  ).toString('base64');

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      Authorization: `Basic ${credentials}`,
      'Content-Type': 'application/json',
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
    signal: AbortSignal.timeout(10_000),
  });

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new RazorpayError(
      data?.error?.description || `Razorpay answered with status ${response.status}.`,
      response.status
    );
  }
  return data as T;
}

export function createRazorpayOrder(amountPaise: number, ourOrderId: string) {
  if (!Number.isInteger(amountPaise) || amountPaise < 100) {
    throw new RazorpayError('Order amount must be at least 100 paise (₹1).', 400);
  }
  return request<{ id: string }>('POST', '/orders', {
    amount: amountPaise,
    currency: 'INR',
    receipt: ourOrderId,
    notes: { orderId: ourOrderId },
  });
}

export async function fetchOrderPayments(razorpayOrderId: string) {
  const result = await request<{ items: RazorpayPayment[] }>(
    'GET',
    `/orders/${encodeURIComponent(razorpayOrderId)}/payments`
  );
  return result.items;
}

export function fetchPayment(paymentId: string) {
  return request<RazorpayPayment>('GET', `/payments/${encodeURIComponent(paymentId)}`);
}

/** Collects an approved payment. Fine to call if it has already been collected. */
export async function capturePayment(payment: RazorpayPayment) {
  const path = `/payments/${encodeURIComponent(payment.id)}`;
  try {
    return await request<RazorpayPayment>('POST', `${path}/capture`, {
      amount: payment.amount,
      currency: payment.currency,
    });
  } catch (error) {
    // Razorpay refuses a second capture, for example when the browser and the
    // webhook report the same payment together. Check before giving up.
    const latest = await request<RazorpayPayment>('GET', path);
    if (latest.status === 'captured') return latest;
    throw error;
  }
}

/** Razorpay never pays out twice for the same idempotency key. */
export function createRazorpayRefund(options: {
  paymentId: string;
  amountPaise: number;
  refundId: string;
  idempotencyKey: string;
}) {
  return request<RazorpayRefund>(
    'POST',
    `/payments/${encodeURIComponent(options.paymentId)}/refund`,
    { amount: options.amountPaise, speed: 'normal', notes: { refundId: options.refundId } },
    { 'X-Refund-Idempotency': options.idempotencyKey }
  );
}

function hmacMatches(message: string, secret: string, signature: string) {
  const expected = crypto.createHmac('sha256', secret).update(message).digest();
  const received = Buffer.from(signature, 'hex');
  return received.length === expected.length && crypto.timingSafeEqual(received, expected);
}

/**
 * Confirms that a payment result really came from Razorpay. Pass the Razorpay
 * order id saved on our order, not the one sent by the browser.
 */
export function isPaymentSignatureValid(
  savedRazorpayOrderId: string,
  paymentId: string,
  signature: string
) {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return false;
  return hmacMatches(`${savedRazorpayOrderId}|${paymentId}`, secret, signature);
}

export function isWebhookSignatureValid(rawBody: string, signature: string) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return false;
  return hmacMatches(rawBody, secret, signature);
}
