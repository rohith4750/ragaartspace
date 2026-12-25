'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import StatusBadge from '@/components/orders/StatusBadge';
import { useAdminOrders } from '@/hooks/useAdminOrders';
import { formatDate } from '@/lib/dates';
import { formatRupees } from '@/lib/money';
import { DISPATCHED_STATUSES, orderNumber, UNPAID_STATUSES } from '@/lib/order-status';
import type { Order } from '@/types';
import OrderPanel from './OrderPanel';

const FILTERS = ['All', 'Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled', 'Returned', 'Unpaid'];

/** Unpaid checkouts are kept out of "All", because there is nothing to pack for them. */
function matchesFilter(order: Order, filter: string) {
  const isUnpaid = UNPAID_STATUSES.includes(order.orderStatus);
  if (filter === 'Unpaid') return isUnpaid;
  return !isUnpaid && (filter === 'All' || order.orderStatus === filter);
}

export default function AdminOrdersPage() {
  const { data: orders = [], isLoading, error } = useAdminOrders();
  const [filter, setFilter] = useState('All');
  const [openId, setOpenId] = useState<string | null>(null);

  const shown = orders.filter((order) => matchesFilter(order, filter));

  return (
    <div className="space-y-10">
      <div className="space-y-4">
        <div>
          <h1 className="font-serif text-3xl text-brand-dark mb-2">Order Management</h1>
          <p className="text-sm text-brand-dark/60">
            Open an order to see what to pack, ship it, cancel it or follow up a refund.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={filter === option}
              onClick={() => setFilter(option)}
              className={`px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                filter === option
                  ? 'bg-brand-accent text-white shadow-xs'
                  : 'bg-brand-card border border-[#EAE3DB] text-brand-dark/70 hover:border-brand-accent hover:text-brand-dark'
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-brand-card rounded-2xl border border-[#EAE3DB] shadow-xs p-6">
        {isLoading ? (
          <div className="space-y-4 py-8 animate-pulse">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-12 bg-[#EAE3DB]/30 rounded-xl" />
            ))}
          </div>
        ) : error ? (
          <div className="text-center py-12 text-red-600 font-medium">
            Failed to load orders. Please refresh the page.
          </div>
        ) : shown.length === 0 ? (
          <div className="text-center py-12 text-brand-dark/50 font-serif">No orders here.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="text-xs uppercase tracking-wider text-brand-dark/60 border-b border-[#F8F4EF]">
                  <th className="pb-3 pr-4 font-semibold">Order</th>
                  <th className="pb-3 pr-4 font-semibold">Customer</th>
                  <th className="pb-3 pr-4 font-semibold">Items</th>
                  <th className="pb-3 pr-4 font-semibold">Amount</th>
                  <th className="pb-3 pr-4 font-semibold">Payment</th>
                  <th className="pb-3 pr-4 font-semibold">Status</th>
                  <th className="pb-3 font-semibold text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F8F4EF] text-brand-dark/80">
                {shown.map((order) => {
                  const isOpen = openId === order.id;
                  const shipment = DISPATCHED_STATUSES.includes(order.orderStatus)
                    ? order.shipments[0]
                    : undefined;
                  return (
                    <React.Fragment key={order.id}>
                      <tr className="align-top">
                        <td className="py-4 pr-4">
                          <span className="block font-medium text-brand-dark">#{orderNumber(order.id)}</span>
                          <span className="block text-xs text-brand-dark/60 whitespace-nowrap">
                            {formatDate(order.createdAt)}
                          </span>
                        </td>
                        <td className="py-4 pr-4">
                          <span className="block text-brand-dark font-medium">{order.customerName}</span>
                          <span className="block text-xs text-brand-dark/60">{order.phone}</span>
                        </td>
                        <td className="py-4 pr-4">
                          {order.items.map((item) => (
                            <span key={item.id} className="block font-serif">
                              {item.title} × {item.quantity}
                            </span>
                          ))}
                        </td>
                        <td className="py-4 pr-4 font-serif font-medium">{formatRupees(order.amount)}</td>
                        <td className="py-4 pr-4">
                          <StatusBadge status={order.paymentStatus} />
                        </td>
                        <td className="py-4 pr-4 space-y-1">
                          <StatusBadge status={order.orderStatus} />
                          {shipment && (
                            <span className="block text-xs text-brand-dark/60">
                              {shipment.courierPartner} #{shipment.trackingId}
                            </span>
                          )}
                        </td>
                        <td className="py-4 text-right">
                          <button
                            type="button"
                            aria-expanded={isOpen}
                            onClick={() => setOpenId(isOpen ? null : order.id)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-dark hover:text-brand-accent cursor-pointer"
                          >
                            {isOpen ? 'Close' : 'Manage'}
                            {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </button>
                        </td>
                      </tr>
                      {isOpen && (
                        <tr>
                          <td colSpan={7} className="pb-6">
                            {/* The key resets the form after the order has changed. */}
                            <OrderPanel key={`${order.orderStatus}-${order.paymentStatus}`} order={order} />
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
