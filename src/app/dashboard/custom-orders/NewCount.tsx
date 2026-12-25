'use client';

import React from 'react';
import { useCustomOrders } from '@/hooks/useAdminOrders';
import { CUSTOM_ORDER_STATUS } from '@/lib/order-status';

/** How many custom orders nobody has started on yet. Shows nothing if there are none. */
export default function NewCount() {
  const { data: customOrders = [] } = useCustomOrders();
  const count = customOrders.filter(({ status }) => status === CUSTOM_ORDER_STATUS.NEW).length;
  if (count === 0) return null;

  return (
    <span
      title={`${count} new`}
      className="min-w-5 px-1.5 py-0.5 rounded-full bg-brand-accent text-white text-[10px] font-bold leading-none text-center"
    >
      {count}
    </span>
  );
}
