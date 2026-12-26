'use client';

import React from 'react';
import Chip from '@mui/material/Chip';
import { useCustomOrders } from '@/hooks/useAdminOrders';
import { CUSTOM_ORDER_STATUS } from '@/lib/order-status';

/** How many custom orders nobody has started on yet. Shows nothing if there are none. */
export default function NewCount() {
  const { data: customOrders = [] } = useCustomOrders();
  const count = customOrders.filter(({ status }) => status === CUSTOM_ORDER_STATUS.NEW).length;
  if (count === 0) return null;

  return <Chip size="small" color="secondary" label={count} title={`${count} new`} />;
}
