'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { sendJson } from '@/lib/send-json';

interface Props {
  orderId: string;
  token: string | null;
  willRefund: boolean;
}

export default function CancelOrder({ orderId, token, willRefund }: Props) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSending(true);
    try {
      await sendJson(`/api/orders/${orderId}/cancel`, { token, reason });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    }
    setIsSending(false);
    router.refresh();
  };

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="link min-h-11 cursor-pointer px-1"
      >
        Cancel this order
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="card space-y-3.5 p-4 lg:p-6">
      <h2 className="title-small">Cancel this order?</h2>
      <p>
        {willRefund
          ? 'We will refund the full amount to the account you paid from. Banks usually take 5 to 7 working days.'
          : 'You have not been charged for this order.'}
      </p>
      <label className="block">
        <span className="label">Reason (optional)</span>
        <input
          type="text"
          maxLength={300}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="field"
        />
      </label>
      {error && <p role="alert" className="problem">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={isSending}
          className="btn btn-red"
        >
          {isSending ? 'Cancelling...' : 'Yes, cancel it'}
        </button>
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          className="btn btn-line"
        >
          Keep my order
        </button>
      </div>
    </form>
  );
}
