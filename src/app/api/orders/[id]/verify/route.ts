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
    const { razorpay_payment_id, razorpay_signature } = await request.json();
    const isPaid = await confirmPayment(id, razorpay_payment_id, razorpay_signature);
    return NextResponse.json({ isPaid });
  } catch (error) {
    return errorResponse(error, 'We could not check your payment yet.');
  }
}
