'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import StatusBadge from '@/components/orders/StatusBadge';
import { useAdminAction } from '@/hooks/useAdminOrders';
import { COURIERS } from '@/lib/couriers';
import { formatRupees } from '@/lib/money';
import {
  CANCELLABLE_STATUSES,
  DISPATCHED_STATUSES,
  FULFILMENT_STATUSES,
  isPaid,
  ORDER_STATUS,
  PAYMENT_STATUS,
  REFUND_STATUS,
} from '@/lib/order-status';
import type { Order } from '@/types';

const INPUT_CLASS =
  'bg-white border border-[#EAE3DB] rounded-lg px-3 py-2 text-sm text-brand-dark focus:outline-hidden focus:border-brand-accent';
const BUTTON_CLASS =
  'border border-[#EAE3DB] bg-white hover:border-brand-dark disabled:opacity-60 text-brand-dark text-xs font-semibold px-4 py-2 rounded-full cursor-pointer';

/** Everything an admin can see and do for one order. */
export default function OrderPanel({ order }: { order: Order }) {
  const action = useAdminAction();
  const url = `/api/orders/${order.id}`;

  const wasDispatched = DISPATCHED_STATUSES.includes(order.orderStatus);
  const shipment = wasDispatched ? order.shipments[0] : undefined;
  const [orderStatus, setOrderStatus] = useState(order.orderStatus);
  const [courierPartner, setCourierPartner] = useState(shipment?.courierPartner ?? '');
  const [trackingId, setTrackingId] = useState(shipment?.trackingId ?? '');

  const canUpdate =
    FULFILMENT_STATUSES.includes(order.orderStatus) &&
    isPaid(order.paymentStatus) &&
    order.paymentStatus !== PAYMENT_STATUS.REFUNDED;
  const canMarkPaid = !isPaid(order.paymentStatus) && order.orderStatus !== ORDER_STATUS.CANCELLED;
  const needsCourier = DISPATCHED_STATUSES.includes(orderStatus);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    action.mutate({
      url,
      body: { orderStatus, ...(needsCourier && { courierPartner, trackingId }) },
    });
  };

  const handleMarkPaid = () => {
    if (confirm('Mark this order as paid? Only do this if you have received the money outside Razorpay.')) {
      action.mutate({ url, body: { markPaid: true } });
    }
  };

  const handleCancel = () => {
    const message = isPaid(order.paymentStatus)
      ? `Cancel this order and refund ${formatRupees(order.amount)}? The customer will see your reason:`
      : 'Cancel this order? The customer will see your reason:';
    const reason = prompt(message, 'Out of stock');
    if (reason !== null) action.mutate({ url: `${url}/cancel`, method: 'POST', body: { reason } });
  };

  const handleRefund = (refundId: string, refundAction: 'retry' | 'mark-done') => {
    const isSure =
      refundAction === 'retry' ||
      confirm('Mark this refund as done? Only do this after you have sent the money back yourself.');
    if (isSure) action.mutate({ url: `/api/refunds/${refundId}`, body: { action: refundAction } });
  };

  return (
    <div className="bg-brand-light border border-[#EAE3DB] rounded-2xl p-5 space-y-6 text-sm text-brand-dark/80">
      {action.error && (
        <p role="alert" className="bg-red-50 text-red-700 border border-red-100 rounded-lg p-3">
          {action.error.message}
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-3">
          <h2 className="font-semibold text-brand-dark">Items to pack</h2>
          {order.items.map((item) => (
            <div key={item.id} className="flex items-center gap-3">
              <img
                src={item.imageUrl}
                alt=""
                className="w-12 h-12 rounded-lg object-cover border border-[#EAE3DB] bg-white"
              />
              <span>
                <span className="block text-brand-dark">
                  {item.title} × {item.quantity}
                </span>
                <span className="block text-xs">
                  {[item.dimensions, item.finish].filter(Boolean).join(', ')}
                </span>
              </span>
            </div>
          ))}
        </div>
        <div className="space-y-1">
          <h2 className="font-semibold text-brand-dark">Deliver to</h2>
          <p>{order.customerName}</p>
          <p className="break-words">{order.address}</p>
          <p>{order.phone}</p>
          <p className="break-all">{order.email}</p>
        </div>
      </div>

      {order.cancelReason && <p>Reason it was closed: {order.cancelReason}</p>}

      {order.refunds.length > 0 && (
        <div className="space-y-2">
          <h2 className="font-semibold text-brand-dark">Refunds</h2>
          {order.refunds.map((refund) => {
            const isFailed = refund.status === REFUND_STATUS.FAILED;
            return (
              <div key={refund.id} className="flex flex-wrap items-center gap-3">
                <span>{formatRupees(refund.amount)}</span>
                <StatusBadge status={refund.status} />
                <span className="text-xs">{refund.failureReason ?? refund.reason}</span>
                {isFailed && (
                  <button
                    type="button"
                    disabled={action.isPending}
                    onClick={() => handleRefund(refund.id, 'retry')}
                    className={BUTTON_CLASS}
                  >
                    Try again
                  </button>
                )}
                {(isFailed || refund.status === REFUND_STATUS.MANUAL) && (
                  <button
                    type="button"
                    disabled={action.isPending}
                    onClick={() => handleRefund(refund.id, 'mark-done')}
                    className={BUTTON_CLASS}
                  >
                    I have paid it back myself
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {canUpdate && (
        <form onSubmit={handleSave} className="flex flex-wrap items-end gap-3">
          <label className="space-y-1">
            <span className="block text-xs font-semibold">Status</span>
            <select value={orderStatus} onChange={(e) => setOrderStatus(e.target.value)} className={INPUT_CLASS}>
              {FULFILMENT_STATUSES.map((status) => (
                <option key={status}>{status}</option>
              ))}
            </select>
          </label>
          {needsCourier && (
            <>
              <label className="space-y-1">
                <span className="block text-xs font-semibold">Courier</span>
                <input
                  required
                  list="couriers"
                  value={courierPartner}
                  onChange={(e) => setCourierPartner(e.target.value)}
                  className={INPUT_CLASS}
                />
              </label>
              <datalist id="couriers">
                {COURIERS.map((courier) => (
                  <option key={courier} value={courier} />
                ))}
              </datalist>
              <label className="space-y-1">
                <span className="block text-xs font-semibold">Tracking ID</span>
                <input
                  required
                  value={trackingId}
                  onChange={(e) => setTrackingId(e.target.value)}
                  className={INPUT_CLASS}
                />
              </label>
            </>
          )}
          <button
            type="submit"
            disabled={action.isPending}
            className="bg-brand-accent hover:bg-brand-accent-hover disabled:opacity-60 text-white text-xs font-bold uppercase tracking-wider px-6 py-2.5 rounded-full cursor-pointer"
          >
            {action.isPending ? 'Saving...' : 'Save'}
          </button>
        </form>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Link href={`/orders/${order.id}`} className={BUTTON_CLASS}>
          View order page
        </Link>
        {order.invoice && (
          <Link href={`/orders/${order.id}/invoice`} className={BUTTON_CLASS}>
            Invoice {order.invoice.number}
          </Link>
        )}
        {canMarkPaid && (
          <button type="button" disabled={action.isPending} onClick={handleMarkPaid} className={BUTTON_CLASS}>
            Mark as paid
          </button>
        )}
        {CANCELLABLE_STATUSES.includes(order.orderStatus) && (
          <button
            type="button"
            disabled={action.isPending}
            onClick={handleCancel}
            className={`${BUTTON_CLASS} text-red-700`}
          >
            {isPaid(order.paymentStatus) ? 'Cancel and refund' : 'Cancel order'}
          </button>
        )}
      </div>
    </div>
  );
}
