'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { sendJson } from '@/lib/send-json';
import { RETURN_REASONS } from '@/lib/shop';

interface Props {
  orderId: string;
  token: string | null;
  items: { id: string; title: string; available: number }[];
  deadline: string;
}

export default function ReturnItems({ orderId, token, items, deadline }: Props) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');

  const chosen = items
    .map((item) => ({ orderItemId: item.id, quantity: quantities[item.id] ?? 0 }))
    .filter((line) => line.quantity > 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSending(true);
    try {
      await sendJson(`/api/orders/${orderId}/returns`, { token, reason, details, items: chosen });
      setIsOpen(false);
      setQuantities({});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    }
    setIsSending(false);
    router.refresh();
  };

  if (!isOpen) {
    return (
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="button" onClick={() => setIsOpen(true)} className="btn btn-line">
          Return items
        </button>
        <span>You can ask for a return until {deadline}.</span>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="card space-y-3.5 p-4 lg:p-6">
      <h2 className="title-small">Return items</h2>
      <p>Choose what you would like to send back. We will reply by email.</p>

      {items.map((item) => (
        <label key={item.id} className="flex items-center justify-between gap-4">
          <span>{item.title}</span>
          <select
            value={quantities[item.id] ?? 0}
            onChange={(e) => setQuantities({ ...quantities, [item.id]: Number(e.target.value) })}
            className="field w-auto"
          >
            {Array.from({ length: item.available + 1 }, (_, quantity) => (
              <option key={quantity} value={quantity}>
                {quantity === 0 ? 'Keep' : `Return ${quantity}`}
              </option>
            ))}
          </select>
        </label>
      ))}

      <label className="block">
        <span className="label">Reason</span>
        <select required value={reason} onChange={(e) => setReason(e.target.value)} className="field">
          <option value="">Choose a reason</option>
          {RETURN_REASONS.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="label">Anything else we should know? (optional)</span>
        <textarea
          rows={3}
          maxLength={1000}
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          className="field"
        />
      </label>

      {error && <p role="alert" className="problem">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={isSending || chosen.length === 0}
          className="btn btn-red"
        >
          {isSending ? 'Sending...' : 'Ask for a return'}
        </button>
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          className="btn btn-line"
        >
          Close
        </button>
      </div>
    </form>
  );
}
