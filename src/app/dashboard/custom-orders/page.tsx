'use client';

import React, { useState } from 'react';
import StatusBadge from '@/components/orders/StatusBadge';
import { useAdminAction, useCustomOrders } from '@/hooks/useAdminOrders';
import { whatsappUrl } from '@/lib/contact';
import { formatDate } from '@/lib/dates';
import { CUSTOM_ORDER_STATUS, orderNumber } from '@/lib/order-status';
import type { CustomOrder } from '@/types';

const INPUT_CLASS =
  'w-full bg-brand-light border border-[#EAE3DB] rounded-lg px-3 py-2 focus:outline-hidden focus:border-brand-accent';
const BUTTON_CLASS =
  'border border-[#EAE3DB] bg-white hover:border-brand-dark disabled:opacity-60 text-brand-dark text-xs font-semibold px-4 py-2 rounded-full cursor-pointer';
const MAIN_BUTTON_CLASS =
  'bg-brand-accent hover:bg-brand-accent-hover disabled:opacity-60 text-white text-xs font-bold px-5 py-2 rounded-full cursor-pointer';

export default function AdminCustomOrdersPage() {
  const { data: customOrders = [], isLoading, error } = useCustomOrders();

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-serif text-3xl text-brand-dark mb-2">Custom Orders</h1>
        <p className="text-sm text-brand-dark/60">
          Requests from your website. Contact the customer to agree the price and the date.
        </p>
      </div>

      {isLoading ? (
        <div className="h-24 bg-[#EAE3DB]/30 rounded-2xl animate-pulse" />
      ) : error ? (
        <p className="text-center py-12 text-red-600 font-medium">
          Failed to load custom orders. Please refresh the page.
        </p>
      ) : customOrders.length === 0 ? (
        <p className="bg-brand-card rounded-2xl border border-[#EAE3DB] text-center py-12 text-brand-dark/60 font-serif">
          No custom order requests yet.
        </p>
      ) : (
        <ul className="space-y-4">
          {customOrders.map((customOrder) => (
            <li key={customOrder.id}>
              <CustomOrderCard customOrder={customOrder} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function CustomOrderCard({ customOrder }: { customOrder: CustomOrder }) {
  const { kind, quantity, idea, size, neededBy, similarTo, customerName, phone, email } = customOrder;
  const url = `/api/custom-orders/${customOrder.id}`;
  const number = orderNumber(customOrder.id);

  const action = useAdminAction();
  const [status, setStatus] = useState(customOrder.status);
  const [note, setNote] = useState(customOrder.note ?? '');
  const isChanged = status !== customOrder.status || note.trim() !== (customOrder.note ?? '');

  const details = [
    ['Size', size],
    ['Needed by', neededBy && formatDate(neededBy)],
    ['Similar to', similarTo],
  ].filter(([, value]) => value);
  const whatsapp = whatsappUrl(
    phone,
    `Hello ${customerName}, thank you for your custom order request #${number} at Raaga Artspace.`
  );

  const handleDelete = () => {
    if (confirm(`Delete the request from ${customerName}, with its photos? This can't be undone.`)) {
      action.mutate({ url, method: 'DELETE' });
    }
  };

  return (
    <div className="bg-brand-card rounded-2xl border border-[#EAE3DB] shadow-xs p-6 space-y-4 text-sm text-brand-dark/80">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span>
          <span className="font-medium text-brand-dark">
            {kind} × {quantity}
          </span>
          , {customerName}
          <span className="block text-xs text-brand-dark/60">
            #{number}, {formatDate(customOrder.createdAt)}
          </span>
        </span>
        <StatusBadge status={customOrder.status} />
      </div>

      <p className="whitespace-pre-line break-words">{idea}</p>
      {details.length > 0 && (
        <ul>
          {details.map(([label, value]) => (
            <li key={label}>
              {label}: {value}
            </li>
          ))}
        </ul>
      )}

      {customOrder.photos.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {customOrder.photos.map(({ id }, i) => (
            <a key={id} href={`${url}/photos/${id}`} target="_blank" rel="noopener noreferrer">
              <img
                src={`${url}/photos/${id}`}
                alt={`Photo ${i + 1} from ${customerName}`}
                className="w-24 h-24 rounded-xl object-cover border border-[#EAE3DB]"
              />
            </a>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {whatsapp && (
          <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={BUTTON_CLASS}>
            WhatsApp
          </a>
        )}
        <a href={`tel:${phone}`} className={BUTTON_CLASS}>
          Call {phone}
        </a>
        {email && (
          <a href={`mailto:${email}`} className={`${BUTTON_CLASS} break-all`}>
            Email {email}
          </a>
        )}
      </div>

      {action.error && (
        <p role="alert" className="bg-red-50 text-red-700 border border-red-100 rounded-lg p-3">
          {action.error.message}
        </p>
      )}

      <div className="flex flex-wrap items-end gap-3 border-t border-[#EAE3DB] pt-4">
        <label className="space-y-1">
          <span className="block text-xs font-semibold">Status</span>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={INPUT_CLASS}>
            {Object.values(CUSTOM_ORDER_STATUS).map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        <label className="flex-grow space-y-1">
          <span className="block text-xs font-semibold">Private note (the customer does not see it)</span>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={2000}
            placeholder="e.g. the price and date you agreed"
            className={INPUT_CLASS}
          />
        </label>
        <button
          type="button"
          disabled={action.isPending || !isChanged}
          onClick={() => action.mutate({ url, body: { status, note } })}
          className={MAIN_BUTTON_CLASS}
        >
          Save
        </button>
        <button type="button" disabled={action.isPending} onClick={handleDelete} className={BUTTON_CLASS}>
          Delete
        </button>
      </div>
    </div>
  );
}
