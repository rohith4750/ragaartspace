'use client';

import React, { useState } from 'react';
import Notifications from '@mui/icons-material/Notifications';
import Badge from '@mui/material/Badge';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import ListItemText from '@mui/material/ListItemText';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Tooltip from '@mui/material/Tooltip';
import NextLink from '@/components/ui/NextLink';
import { useAdminOrders, useCustomOrders } from '@/hooks/useAdminOrders';
import { CUSTOM_ORDER_STATUS, ORDER_STATUS, RETURN_STATUS } from '@/lib/order-status';
import { canOpen } from '@/lib/roles';

/** What is waiting for the studio. Managers only see what they can work on. */
export default function NotificationBell({ role }: { role: string }) {
  const { data: orders = [] } = useAdminOrders();
  const { data: customOrders = [] } = useCustomOrders(canOpen('/dashboard/custom-orders', role));
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const close = () => setAnchor(null);

  const ordersWith = (status: string) => orders.filter((order) => order.orderStatus === status).length;
  const notes = [
    { label: 'New orders', count: ordersWith(ORDER_STATUS.PENDING), href: '/dashboard/orders?status=Pending' },
    { label: 'Orders to send', count: ordersWith(ORDER_STATUS.PROCESSING), href: '/dashboard/orders?status=Processing' },
    {
      label: 'New custom orders',
      count: customOrders.filter(({ status }) => status === CUSTOM_ORDER_STATUS.NEW).length,
      href: '/dashboard/custom-orders',
    },
    {
      label: 'Return requests',
      count: orders.flatMap((order) => order.returnRequests).filter(({ status }) => status === RETURN_STATUS.REQUESTED)
        .length,
      href: '/dashboard/returns',
    },
  ].filter(({ count, href }) => count > 0 && canOpen(href.split('?')[0], role));
  const total = notes.reduce((sum, { count }) => sum + count, 0);

  return (
    <>
      <Tooltip title="What is waiting">
        <IconButton
          onClick={(e) => setAnchor(e.currentTarget)}
          aria-label={`Notifications, ${total} waiting`}
          aria-haspopup="menu"
        >
          <Badge badgeContent={total} color="primary">
            <Notifications />
          </Badge>
        </IconButton>
      </Tooltip>
      <Menu anchorEl={anchor} open={!!anchor} onClose={close} slotProps={{ paper: { sx: { minWidth: 250 } } }}>
        {notes.length === 0 ? (
          <MenuItem onClick={close}>Nothing is waiting</MenuItem>
        ) : (
          notes.map(({ label, count, href }) => (
            <MenuItem key={label} component={NextLink} href={href} onClick={close}>
              <ListItemText>{label}</ListItemText>
              <Chip size="small" color="primary" label={count} sx={{ ml: 2 }} />
            </MenuItem>
          ))
        )}
      </Menu>
    </>
  );
}
