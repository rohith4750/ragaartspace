'use client';

import React, { useState } from 'react';
import AccountBalanceWallet from '@mui/icons-material/AccountBalanceWallet';
import CurrencyRupee from '@mui/icons-material/CurrencyRupee';
import PendingActions from '@mui/icons-material/PendingActions';
import Replay from '@mui/icons-material/Replay';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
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
import NextLink from '@/components/ui/NextLink';
import { useAdminOrders } from '@/hooks/useAdminOrders';
import { formatDate } from '@/lib/dates';
import { formatRupees, toPaise, toRupees } from '@/lib/money';
import { isPaid, netRevenue, orderNumber } from '@/lib/order-status';
import type { Order } from '@/types';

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

const COLUMNS: GridColDef<Order>[] = [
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
    minWidth: 160,
    renderCell: ({ row }) => (
      <Box>
        <Typography sx={{ fontWeight: 600, lineHeight: 1.3 }}>{row.customerName}</Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', overflowWrap: 'anywhere' }}>
          {row.email}
        </Typography>
        <Stack direction="row" sx={{ display: { xs: 'flex', md: 'none' }, mt: 0.5, gap: 1, alignItems: 'center' }}>
          <StatusBadge status={row.paymentStatus} />
          {formatRupees(row.amount)}
        </Stack>
      </Box>
    ),
  },
  {
    field: 'amount',
    headerName: 'Amount',
    type: 'number',
    width: 110,
    renderCell: ({ value }) => formatRupees(value),
  },
  {
    field: 'refunded',
    headerName: 'Refunded',
    type: 'number',
    width: 110,
    valueGetter: (_, order) => refundedOf(order),
    renderCell: ({ value }) => (value > 0 ? formatRupees(value) : '—'),
  },
  {
    field: 'net',
    headerName: 'Net',
    type: 'number',
    width: 110,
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
    field: 'actions',
    headerName: 'Order',
    width: 100,
    sortable: false,
    filterable: false,
    disableExport: true,
    renderCell: ({ row }) => (
      <Button size="small" variant="outlined" component={NextLink} href={`/dashboard/orders?order=${row.id}`}>
        Open
      </Button>
    ),
  },
];

export default function PaymentsPage() {
  const { data: orders = [], isLoading, error } = useAdminOrders();
  const isPhone = useMediaQuery(useTheme().breakpoints.down('md'));
  const [tab, setTab] = useState<TabKey>('All');

  const paidOrders = orders.filter((order) => isPaid(order.paymentStatus));
  const unpaidOrders = orders.filter((order) => !isPaid(order.paymentStatus));
  const totalCollected = toRupees(paidOrders.reduce((sum, order) => sum + toPaise(order.amount), 0));
  const totalRefunded = toRupees(paidOrders.reduce((sum, order) => sum + toPaise(refundedOf(order)), 0));
  const totalNet = toRupees(toPaise(totalCollected) - toPaise(totalRefunded));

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
        text="Every customer payment, Razorpay ID and refund in one place."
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
          columns={COLUMNS}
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
                razorpayOrderId: false,
                ...(isPhone && {
                  id: false,
                  paidAt: false,
                  amount: false,
                  refunded: false,
                  net: false,
                  paymentStatus: false,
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
    </>
  );
}
