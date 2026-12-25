'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { formatRupees, toRupees } from '@/lib/money';
import type { PaymentDetails } from '@/lib/orders';
import { payForOrder } from '@/lib/pay';

interface Props {
  orderId: string;
  token: string | null;
  payment: PaymentDetails;
}

export default function PayNow({ orderId, token, payment }: Props) {
  const router = useRouter();
  const [isPaying, setIsPaying] = useState(false);
  const [message, setMessage] = useState('');

  const handleClick = async () => {
    setMessage('');
    setIsPaying(true);
    try {
      const outcome = await payForOrder(orderId, token, payment);
      if (outcome === 'not-paid') setMessage('Your payment was not completed.');
      if (outcome === 'unconfirmed') setMessage('We are confirming your payment. Please refresh in a minute.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Something went wrong. Please try again.');
    }
    setIsPaying(false);
    router.refresh();
  };

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleClick}
        disabled={isPaying}
        className="bg-brand-accent hover:bg-brand-accent-hover disabled:opacity-60 text-white text-xs font-bold tracking-widest uppercase px-8 py-3.5 rounded-full transition-colors cursor-pointer"
      >
        {isPaying ? 'Waiting for payment...' : `Pay ${formatRupees(toRupees(payment.amountPaise))}`}
      </button>
      {message && <p role="alert" className="text-xs text-red-700">{message}</p>}
    </div>
  );
}
