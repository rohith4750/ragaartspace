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
        className="text-xs font-semibold text-brand-dark/60 hover:text-red-700 underline cursor-pointer"
      >
        Cancel this order
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="border border-[#EAE3DB] rounded-2xl p-5 space-y-4 text-sm text-brand-dark/80">
      <h2 className="font-serif text-lg text-brand-dark">Cancel this order?</h2>
      <p>
        {willRefund
          ? 'We will refund the full amount to the account you paid from. Banks usually take 5 to 7 working days.'
          : 'You have not been charged for this order.'}
      </p>
      <label className="block space-y-2">
        <span className="block text-xs font-semibold">Reason (optional)</span>
        <input
          type="text"
          maxLength={300}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="w-full bg-brand-light border border-[#EAE3DB] rounded-xl px-4 py-2.5 text-sm focus:outline-hidden focus:border-brand-accent"
        />
      </label>
      {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={isSending}
          className="bg-red-700 hover:bg-red-800 disabled:opacity-60 text-white text-xs font-bold uppercase tracking-wider px-6 py-3 rounded-full cursor-pointer"
        >
          {isSending ? 'Cancelling...' : 'Yes, cancel it'}
        </button>
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          className="border border-[#EAE3DB] hover:border-brand-dark text-xs font-bold uppercase tracking-wider px-6 py-3 rounded-full cursor-pointer"
        >
          Keep my order
        </button>
      </div>
    </form>
  );
}
