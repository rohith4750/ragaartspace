'use client';

import React, { useState } from 'react';
import StatusBadge from '@/components/orders/StatusBadge';
import { useAdminAction, useAdminOrders } from '@/hooks/useAdminOrders';
import { formatDate } from '@/lib/dates';
import { formatRupees, sumLines } from '@/lib/money';
import { orderNumber, RETURN_STATUS } from '@/lib/order-status';
import type { Order, ReturnRequest } from '@/types';

const BUTTON_CLASS =
  'border border-[#EAE3DB] bg-white hover:border-brand-dark disabled:opacity-60 text-brand-dark text-xs font-semibold px-4 py-2 rounded-full cursor-pointer';
const MAIN_BUTTON_CLASS =
  'bg-brand-accent hover:bg-brand-accent-hover disabled:opacity-60 text-white text-xs font-bold px-5 py-2 rounded-full cursor-pointer';

export default function AdminReturnsPage() {
  const { data: orders = [], isLoading, error } = useAdminOrders();
  const requests = orders
    .flatMap((order) => order.returnRequests.map((request) => ({ order, request })))
    .sort((a, b) => +new Date(b.request.createdAt) - +new Date(a.request.createdAt));

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-serif text-3xl text-brand-dark mb-2">Returns</h1>
        <p className="text-sm text-brand-dark/60">
          Approve a request, wait for the parcel, then complete it to send the refund.
        </p>
      </div>

      {isLoading ? (
        <div className="h-24 bg-[#EAE3DB]/30 rounded-2xl animate-pulse" />
      ) : error ? (
        <p className="text-center py-12 text-red-600 font-medium">Failed to load returns. Please refresh the page.</p>
      ) : requests.length === 0 ? (
        <p className="bg-brand-card rounded-2xl border border-[#EAE3DB] text-center py-12 text-brand-dark/60 font-serif">
          No return requests.
        </p>
      ) : (
        <ul className="space-y-4">
          {requests.map(({ order, request }) => (
            <li key={request.id}>
              <ReturnCard order={order} request={request} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ReturnCard({ order, request }: { order: Order; request: ReturnRequest }) {
  const action = useAdminAction();
  const [note, setNote] = useState('');
  const [shouldRestock, setShouldRestock] = useState(true);

  const lines = request.items.flatMap(({ orderItemId, quantity }) => {
    const item = order.items.find(({ id }) => id === orderItemId);
    return item ? [{ ...item, quantity }] : [];
  });
  const refund = formatRupees(sumLines(lines));

  const send = (body: object) => action.mutate({ url: `/api/returns/${request.id}`, body });
  const handleComplete = () => {
    if (confirm(`Refund ${refund} to ${order.customerName}? This can't be undone.`)) {
      send({ action: 'complete', restock: shouldRestock });
    }
  };

  return (
    <div className="bg-brand-card rounded-2xl border border-[#EAE3DB] shadow-xs p-6 space-y-4 text-sm text-brand-dark/80">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span>
          <span className="font-medium text-brand-dark">Order #{orderNumber(order.id)}</span>, {order.customerName}
          <span className="block text-xs text-brand-dark/60">Requested on {formatDate(request.createdAt)}</span>
        </span>
        <StatusBadge status={request.status} />
      </div>

      <ul>
        {lines.map((line) => (
          <li key={line.id}>
            {line.title} × {line.quantity} {line.finish && `(${line.finish})`}
          </li>
        ))}
      </ul>
      <p>
        Reason: {request.reason}
        {request.details && <span className="block whitespace-pre-line">{request.details}</span>}
      </p>
      <p>Refund for these items: {refund}</p>
      {request.adminNote && <p>Your reply: {request.adminNote}</p>}

      {action.error && (
        <p role="alert" className="bg-red-50 text-red-700 border border-red-100 rounded-lg p-3">
          {action.error.message}
        </p>
      )}

      {request.status === RETURN_STATUS.REQUESTED && (
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex-grow space-y-1">
            <span className="block text-xs font-semibold">Message to the customer (needed if you reject)</span>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={500}
              className="w-full bg-brand-light border border-[#EAE3DB] rounded-lg px-3 py-2 focus:outline-hidden focus:border-brand-accent"
            />
          </label>
          <button
            type="button"
            disabled={action.isPending}
            onClick={() => send({ action: 'approve', note })}
            className={MAIN_BUTTON_CLASS}
          >
            Approve
          </button>
          <button
            type="button"
            disabled={action.isPending}
            onClick={() => send({ action: 'reject', note })}
            className={BUTTON_CLASS}
          >
            Reject
          </button>
        </div>
      )}

      {request.status === RETURN_STATUS.APPROVED && (
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={shouldRestock}
              onChange={(e) => setShouldRestock(e.target.checked)}
            />
            These can be sold again, so add them back to stock
          </label>
          <button type="button" disabled={action.isPending} onClick={handleComplete} className={MAIN_BUTTON_CLASS}>
            Items received, refund {refund}
          </button>
        </div>
      )}
    </div>
  );
}
