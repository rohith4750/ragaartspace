import { NextRequest, NextResponse } from 'next/server';
import { errorResponse } from '@/lib/api-error';
import { getAdminSession } from '@/lib/auth';
import { toRupees } from '@/lib/money';
import { prisma } from '@/lib/prisma';
import { fetchPayment, isRazorpayConfigured } from '@/lib/razorpay';

/** Admin only: fetches live payment method, fee, tax and net settlement from Razorpay. */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!(await getAdminSession())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!isRazorpayConfigured()) {
      return NextResponse.json(
        { error: 'RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are not configured on this server.' },
        { status: 503 }
      );
    }

    const { id } = await params;
    const order = await prisma.order.findUnique({
      where: { id },
      select: { razorpayPaymentId: true },
    });
    if (!order?.razorpayPaymentId) {
      return NextResponse.json({ error: 'No Razorpay payment recorded for this order.' }, { status: 404 });
    }

    const payment = await fetchPayment(order.razorpayPaymentId);
    const feePaise = payment.fee ?? 0;
    const taxPaise = payment.tax ?? 0;
    const detailParts = [
      payment.vpa,
      payment.bank,
      payment.wallet,
      payment.card ? [payment.card.network, payment.card.type, payment.card.last4 && `•••• ${payment.card.last4}`].filter(Boolean).join(' ') : null,
    ].filter(Boolean);

    return NextResponse.json({
      id: payment.id,
      status: payment.status,
      method: payment.method ?? 'unknown',
      detail: detailParts.join(' · ') || null,
      amount: toRupees(payment.amount),
      fee: toRupees(feePaise),
      tax: toRupees(taxPaise),
      netSettlement: toRupees(Math.max(0, payment.amount - feePaise)),
    });
  } catch (error) {
    return errorResponse(error, 'Could not fetch live Razorpay payment details.');
  }
}
