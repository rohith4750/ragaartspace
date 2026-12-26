'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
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
      <Button variant="contained" onClick={handleClick} disabled={isPaying}>
        {isPaying ? 'Waiting for payment...' : `Pay ${formatRupees(toRupees(payment.amountPaise))}`}
      </Button>
      {message && <Alert severity="warning">{message}</Alert>}
    </div>
  );
}
