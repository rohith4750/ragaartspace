import { NextRequest, NextResponse } from 'next/server';
import { checkPayment } from '@/lib/orders';
import { prisma } from '@/lib/prisma';
import { isWebhookSignatureValid } from '@/lib/razorpay';
import { recordRefundUpdate } from '@/lib/refunds';

/**
 * Razorpay calls this when a payment or refund changes, so orders are updated
 * even if the customer closes the page straight after paying. Razorpay may send
 * the same message more than once; every handler below can cope with that.
 */
export async function POST(request: NextRequest) {
  // The signature covers the exact text that was sent, so read it before parsing.
  const rawBody = await request.text();
  const signature = request.headers.get('x-razorpay-signature') ?? '';
  if (!isWebhookSignatureValid(rawBody, signature)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  try {
    const { event, payload } = JSON.parse(rawBody);
    if (['payment.authorized', 'payment.captured', 'order.paid'].includes(event)) {
      const razorpayOrderId = payload.payment.entity.order_id;
      const order =
        razorpayOrderId && (await prisma.order.findUnique({ where: { razorpayOrderId } }));
      if (order) await checkPayment(order.id);
    } else if (event === 'refund.processed' || event === 'refund.failed') {
      await recordRefundUpdate(payload.refund.entity);
    }
    return NextResponse.json({ received: true });
  } catch (error) {
    // Any answer other than 2xx makes Razorpay try again later.
    console.error('Razorpay webhook failed', error);
    return NextResponse.json({ error: 'Please try again' }, { status: 500 });
  }
}
