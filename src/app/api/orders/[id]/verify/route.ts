import { NextRequest, NextResponse } from 'next/server';
import { errorResponse } from '@/lib/api-error';
import { confirmPayment } from '@/lib/orders';

/**
 * Called by the browser when Razorpay's window reports a payment. No login is
 * needed: only Razorpay can produce a valid signature for this order.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json().catch(() => null);
    const { razorpay_payment_id, razorpay_signature } = (body ?? {}) as Record<string, unknown>;
    if (
      typeof razorpay_payment_id !== 'string' ||
      !razorpay_payment_id ||
      typeof razorpay_signature !== 'string' ||
      !razorpay_signature
    ) {
      return NextResponse.json(
        { error: 'Missing required payment verification fields.' },
        { status: 400 }
      );
    }
    const isPaid = await confirmPayment(id, razorpay_payment_id, razorpay_signature);
    return NextResponse.json({ isPaid });
  } catch (error) {
    return errorResponse(error, 'We could not check your payment yet.');
  }
}
