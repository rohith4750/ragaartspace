'use client';

import React, { useState } from 'react';
import AccountBalanceWallet from '@mui/icons-material/AccountBalanceWallet';
import Close from '@mui/icons-material/Close';
import CurrencyRupee from '@mui/icons-material/CurrencyRupee';
import PendingActions from '@mui/icons-material/PendingActions';
import Replay from '@mui/icons-material/Replay';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Drawer from '@mui/material/Drawer';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import { DataGrid, type GridColDef } from '@mui/x-data-grid';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import StatusBadge from '@/components/orders/StatusBadge';
import { useAdminOrders } from '@/hooks/useAdminOrders';
import { formatDate } from '@/lib/dates';
import { formatRupees, toPaise, toRupees } from '@/lib/money';
import { isPaid, netRevenue, orderNumber } from '@/lib/order-status';
import type { Order } from '@/types';
import OrderPanel from '../orders/OrderPanel';

const TABS = ['All', 'Paid', 'Refunds', 'Unpaid'] as const;
type TabKey = (typeof TABS)[number];

const refundedOf = (order: Order) =>
  toRupees(order.refunds.reduce((sum, refund) => sum + toPaise(refund.amount), 0));

function matchesTab(order: Order, tab: TabKey) {
  if (tab === 'All') return true;
  if (tab === 'Paid') return isPaid(order.paymentStatus) && order.refunds.length === 0;
  if (tab === 'Refunds') return order.refunds.length > 0;
  return !isPaid(order.paymentStatus);
}

export default function PaymentsPage() {
  const { data: orders = [], isLoading, error } = useAdminOrders();
  const isPhone = useMediaQuery(useTheme().breakpoints.down('md'));
  const [tab, setTab] = useState<TabKey>('All');
  const [openId, setOpenId] = useState<string | null>(null);
  const open = orders.find(({ id }) => id === openId);

  const paidOrders = orders.filter((order) => isPaid(order.paymentStatus));
  const unpaidOrders = orders.filter((order) => !isPaid(order.paymentStatus));
  const totalCollected = toRupees(paidOrders.reduce((sum, order) => sum + toPaise(order.amount), 0));
  const totalRefunded = toRupees(paidOrders.reduce((sum, order) => sum + toPaise(refundedOf(order)), 0));
  const totalNet = toRupees(toPaise(totalCollected) - toPaise(totalRefunded));

  const columns: GridColDef<Order>[] = [
    {
      field: 'id',
      headerName: 'Order',
      width: 115,
      valueGetter: (_, order) => `#${orderNumber(order.id)}`,
    },
    {
      field: 'paidAt',
      headerName: 'Date',
      type: 'dateTime',
      width: 165,
      valueGetter: (_, order) => new Date(order.paidAt ?? order.createdAt),
      valueFormatter: (value: Date) => formatDate(value),
    },
    {
      field: 'customerName',
      headerName: 'Customer',
      flex: 1,
      minWidth: 180,
      renderCell: ({ row }) => (
        <Box>
          <Typography sx={{ fontWeight: 600, lineHeight: 1.3 }}>{row.customerName}</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', overflowWrap: 'anywhere' }}>
            {row.phone}
          </Typography>
          <Stack direction="row" sx={{ display: { xs: 'flex', md: 'none' }, mt: 0.5, gap: 1, alignItems: 'center' }}>
            <StatusBadge status={row.paymentStatus} />
            {formatRupees(row.amount)}
          </Stack>
        </Box>
      ),
    },
    {
      field: 'email',
      headerName: 'Email',
      width: 210,
    },
    {
      field: 'phone',
      headerName: 'Phone',
      width: 135,
    },
    {
      field: 'items',
      headerName: 'Items',
      flex: 1,
      minWidth: 160,
      valueGetter: (_, order) => order.items.map((item) => `${item.title} × ${item.quantity}`).join(', '),
    },
    {
      field: 'amount',
      headerName: 'Amount',
      type: 'number',
      width: 105,
      renderCell: ({ value }) => formatRupees(value),
    },
    {
      field: 'refunded',
      headerName: 'Refunded',
      type: 'number',
      width: 105,
      valueGetter: (_, order) => refundedOf(order),
      renderCell: ({ value }) => (value > 0 ? formatRupees(value) : '—'),
    },
    {
      field: 'net',
      headerName: 'Net',
      type: 'number',
      width: 105,
      valueGetter: (_, order) => netRevenue(order),
      renderCell: ({ value }) => <Typography sx={{ fontWeight: 700 }}>{formatRupees(value)}</Typography>,
    },
    {
      field: 'paymentStatus',
      headerName: 'Payment',
      width: 145,
      renderCell: ({ row }) => <StatusBadge status={row.paymentStatus} />,
    },
    {
      field: 'orderStatus',
      headerName: 'Order status',
      width: 145,
      renderCell: ({ row }) => <StatusBadge status={row.orderStatus} />,
    },
    {
      field: 'razorpayPaymentId',
      headerName: 'Razorpay Payment ID',
      width: 200,
      valueGetter: (_, order) => order.razorpayPaymentId ?? '',
      renderCell: ({ value }) =>
        value ? (
          <Typography sx={{ fontFamily: 'monospace', fontSize: '0.8125rem' }}>{value}</Typography>
        ) : (
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            —
          </Typography>
        ),
    },
    {
      field: 'razorpayOrderId',
      headerName: 'Razorpay Order ID',
      width: 200,
      valueGetter: (_, order) => order.razorpayOrderId ?? '',
    },
    {
      field: 'razorpayRefundId',
      headerName: 'Refund ID',
      width: 185,
      valueGetter: (_, order) =>
        order.refunds
          .map((refund) => refund.razorpayRefundId)
          .filter(Boolean)
          .join(', '),
    },
    {
      field: 'invoice',
      headerName: 'Invoice',
      width: 140,
      valueGetter: (_, order) => order.invoice?.number ?? '',
    },
    {
      field: 'actions',
      headerName: 'Details',
      width: 100,
      sortable: false,
      filterable: false,
      disableExport: true,
      renderCell: ({ row }) => (
        <Button size="small" variant="outlined" onClick={() => setOpenId(row.id)}>
          View
        </Button>
      ),
    },
  ];

  const cards = [
    {
      title: 'Collected',
      value: formatRupees(totalCollected),
      text: `${paidOrders.length} paid orders`,
      icon: CurrencyRupee,
      color: 'success.main',
    },
    {
      title: 'Refunded',
      value: formatRupees(totalRefunded),
      text: `${orders.filter((o) => o.refunds.length > 0).length} orders with refunds`,
      icon: Replay,
      color: 'warning.main',
    },
    {
      title: 'Net received',
      value: formatRupees(totalNet),
      text: 'After refunds',
      icon: AccountBalanceWallet,
      color: 'primary.main',
    },
    {
      title: 'Unpaid / Failed',
      value: String(unpaidOrders.length),
      text: 'Not charged',
      icon: PendingActions,
      color: 'text.secondary',
    },
  ];

  return (
    <>
      <AdminPageHeader
        title="Payments"
        text="Every customer payment, Razorpay ID, refund and order detail in one place."
      />

      <Grid container spacing={2} sx={{ mb: 2 }}>
        {cards.map(({ title, value, text, icon: Icon, color }) => (
          <Grid key={title} size={{ xs: 6, lg: 3 }}>
            <Card sx={{ p: 2, height: '100%' }}>
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography sx={{ color: 'text.secondary', fontWeight: 600 }}>{title}</Typography>
                <Avatar variant="rounded" sx={{ bgcolor: color, color: '#fff', width: 36, height: 36 }}>
                  <Icon fontSize="small" />
                </Avatar>
              </Stack>
              <Typography variant="h4" component="p" sx={{ mt: 1 }}>
                {isLoading ? <Skeleton width="60%" /> : value}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                {text}
              </Typography>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Tabs
        value={tab}
        onChange={(_, value: TabKey) => setTab(value)}
        variant="scrollable"
        allowScrollButtonsMobile
        aria-label="Filter payments"
        sx={{ mb: 2 }}
      >
        {TABS.map((option) => (
          <Tab
            key={option}
            value={option}
            label={option}
            iconPosition="end"
            icon={<Chip size="small" label={orders.filter((order) => matchesTab(order, option)).length} />}
            sx={{ minHeight: 38 }}
          />
        ))}
      </Tabs>

      {error ? (
        <Alert severity="error">Failed to load payments. Please refresh the page.</Alert>
      ) : (
        <DataGrid
          key={String(isPhone)}
          rows={orders.filter((order) => matchesTab(order, tab))}
          columns={columns}
          loading={isLoading}
          showToolbar
          autoHeight
          disableRowSelectionOnClick
          getRowHeight={() => 'auto'}
          pageSizeOptions={[10, 25, 50, 100]}
          initialState={{
            pagination: { paginationModel: { pageSize: 25 } },
            columns: {
              columnVisibilityModel: {
                email: false,
                phone: false,
                items: false,
                razorpayOrderId: false,
                razorpayRefundId: false,
                invoice: false,
                ...(isPhone && {
                  id: false,
                  paidAt: false,
                  amount: false,
                  refunded: false,
                  net: false,
                  paymentStatus: false,
                  orderStatus: false,
                  razorpayPaymentId: false,
                }),
              },
            },
            filter: { filterModel: { items: [], quickFilterExcludeHiddenColumns: false } },
          }}
          slotProps={{ toolbar: { csvOptions: { fileName: 'raaga-payments', utf8WithBom: true, allColumns: true } } }}
          localeText={{ noRowsLabel: 'No payments here yet.' }}
          sx={{ '& .MuiDataGrid-cell': { py: 0.75, display: 'flex', alignItems: 'center' } }}
        />
      )}

      <Drawer
        anchor="right"
        open={!!open}
        onClose={() => setOpenId(null)}
        slotProps={{
          paper: {
            'aria-label': 'Payment and order details',
            sx: { width: { xs: '100%', md: 600 }, bgcolor: 'background.default' },
          },
        }}
      >
        {open && (
          <Box sx={{ p: 2 }}>
            <Stack direction="row" sx={{ alignItems: 'flex-start', justifyContent: 'space-between', mb: 2 }}>
              <Box>
                <Typography variant="h5" component="h2">
                  Order #{orderNumber(open.id)}
                </Typography>
                <Typography sx={{ color: 'text.secondary' }}>
                  {formatDate(open.paidAt ?? open.createdAt)}, {formatRupees(open.amount)}
                </Typography>
                <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                  <StatusBadge status={open.orderStatus} />
                  <StatusBadge status={open.paymentStatus} />
                </Stack>
              </Box>
              <IconButton onClick={() => setOpenId(null)} aria-label="Close payment details">
                <Close />
              </IconButton>
            </Stack>
            <OrderPanel key={`${open.id}-${open.orderStatus}-${open.paymentStatus}`} order={open} />
          </Box>
        )}
      </Drawer>
    </>
  );
}
