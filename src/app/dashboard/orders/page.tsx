'use client';

import React, { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Close from '@mui/icons-material/Close';
import LocalShipping from '@mui/icons-material/LocalShipping';
import ReceiptLong from '@mui/icons-material/ReceiptLong';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import { DataGrid, type GridColDef, type GridRowSelectionModel } from '@mui/x-data-grid';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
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

/** The filter and the open order are in the address, so other pages can link to them. */
function setInAddress(name: 'status' | 'order', value: string | null) {
  const params = new URLSearchParams(window.location.search);
  if (value) params.set(name, value);
  else params.delete(name);
  window.history.replaceState(null, '', params.size > 0 ? `?${params}` : window.location.pathname);
}

const openOrder = (id: string | null) => setInAddress('order', id);

function shipmentText(order: Order) {
  const shipment = DISPATCHED_STATUSES.includes(order.orderStatus) ? order.shipments[0] : undefined;
  return shipment ? `${shipment.courierPartner} #${shipment.trackingId}` : '';
}

const COLUMNS: GridColDef<Order>[] = [
  { field: 'id', headerName: 'Order', width: 115, valueGetter: (_, order) => `#${orderNumber(order.id)}` },
  {
    field: 'createdAt',
    headerName: 'Date',
    type: 'dateTime',
    width: 160,
    valueGetter: (_, order) => new Date(order.createdAt),
    valueFormatter: (value: Date) => formatDate(value),
  },
  {
    field: 'customerName',
    headerName: 'Customer',
    flex: 1,
    minWidth: 160,
    renderCell: ({ row }) => (
      <Box>
        {row.customerName}
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {row.phone}
        </Typography>
        {/* A phone has no space for the columns with these. */}
        <Stack direction="row" sx={{ display: { xs: 'flex', md: 'none' }, mt: 0.5, gap: 1, alignItems: 'center' }}>
          <StatusBadge status={row.orderStatus} />
          {formatRupees(row.amount)}
        </Stack>
      </Box>
    ),
  },
  {
    field: 'items',
    headerName: 'Items',
    flex: 1.4,
    minWidth: 190,
    valueGetter: (_, order) => order.items.map((item) => `${item.title} × ${item.quantity}`).join(', '),
  },
  {
    field: 'amount',
    headerName: 'Amount',
    type: 'number',
    width: 100,
    // Not a formatter, so that the CSV file gets plain numbers.
    renderCell: ({ value }) => formatRupees(value),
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
    width: 195,
    valueGetter: (_, order) => order.razorpayPaymentId ?? '',
  },
  {
    field: 'orderStatus',
    headerName: 'Status',
    width: 130,
    renderCell: ({ row }) => <StatusBadge status={row.orderStatus} />,
  },
  { field: 'shipment', headerName: 'Shipment', width: 170, valueGetter: (_, order) => shipmentText(order) },
  { field: 'phone', headerName: 'Phone', width: 130 },
  { field: 'email', headerName: 'Email', width: 200 },
  {
    field: 'details',
    headerName: 'Details',
    width: 110,
    sortable: false,
    filterable: false,
    disableExport: true,
    renderCell: ({ row }) => (
      <Button size="small" variant="outlined" onClick={() => openOrder(row.id)}>
        Manage
      </Button>
    ),
  },
];

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<Skeleton variant="rounded" height={480} />}>
      <Orders />
    </Suspense>
  );
}

function Orders() {
  const { data: orders = [], isLoading, error } = useAdminOrders();
  const params = useSearchParams();
  const isPhone = useMediaQuery(useTheme().breakpoints.down('md'));
  const wanted = params.get('status') ?? 'All';
  const filter = FILTERS.includes(wanted) ? wanted : 'All';
  const open = orders.find(({ id }) => id === params.get('order'));
  const [selection, setSelection] = useState<GridRowSelectionModel>({ type: 'include', ids: new Set() });
  const visibleRows = orders.filter((order) => matchesFilter(order, filter));
  const selectedIds =
    selection.type === 'exclude'
      ? visibleRows.map((row) => row.id).filter((id) => !selection.ids.has(id))
      : [...selection.ids].map(String);
  const printHref = (mode: 'bill' | 'label') => {
    const query = new URLSearchParams();
    if (mode === 'label') query.set('mode', 'label');
    if (selectedIds.length > 0) query.set('ids', selectedIds.join(','));
    return `/dashboard/orders/packing-slip${query.size > 0 ? `?${query}` : ''}`;
  };

  return (
    <>
      <AdminPageHeader
        title="Orders"
        text="Select orders to print bills or box address labels (10/A4, 12/Legal)."
      >
        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
          <Button variant="outlined" component="a" href={printHref('label')} startIcon={<LocalShipping />}>
            {selectedIds.length > 0 ? `Print ${selectedIds.length} labels` : 'Address labels'}
          </Button>
          <Button variant="contained" component="a" href={printHref('bill')} startIcon={<ReceiptLong />}>
            {selectedIds.length > 0 ? `Print ${selectedIds.length} bills` : 'Bills / slips'}
          </Button>
        </Stack>
      </AdminPageHeader>

      <Tabs
        value={filter}
        onChange={(_, option) => setInAddress('status', option === 'All' ? null : option)}
        variant="scrollable"
        allowScrollButtonsMobile
        aria-label="Show orders that are"
        sx={{ mb: 2 }}
      >
        {FILTERS.map((option) => (
          <Tab
            key={option}
            value={option}
            label={option}
            iconPosition="end"
            icon={<Chip size="small" label={orders.filter((order) => matchesFilter(order, option)).length} />}
            sx={{ minHeight: 38 }}
          />
        ))}
      </Tabs>

      {error ? (
        <Alert severity="error">Failed to load orders. Please refresh the page.</Alert>
      ) : (
        <DataGrid
          // Starts again with the columns that fit when the screen changes.
          key={String(isPhone)}
          rows={visibleRows}
          columns={COLUMNS}
          loading={isLoading}
          showToolbar
          autoHeight
          checkboxSelection
          rowSelectionModel={selection}
          onRowSelectionModelChange={setSelection}
          disableRowSelectionOnClick
          getRowHeight={() => 'auto'}
          pageSizeOptions={[10, 25, 50, 100]}
          initialState={{
            pagination: { paginationModel: { pageSize: 25 } },
            // Still found by the search, and there to switch on.
            columns: { columnVisibilityModel: {
                shipment: false,
                phone: false,
                email: false,
                razorpayPaymentId: false,
                ...(isPhone && {
                  id: false,
                  createdAt: false,
                  items: false,
                  amount: false,
                  paymentStatus: false,
                  orderStatus: false,
                }),
              },
            },
            filter: { filterModel: { items: [], quickFilterExcludeHiddenColumns: false } },
          }}
          slotProps={{ toolbar: { csvOptions: { fileName: 'raaga-orders', utf8WithBom: true, allColumns: true } } }}
          localeText={{ noRowsLabel: 'No orders here.' }}
          sx={{ '& .MuiDataGrid-cell': { py: 0.75, display: 'flex', alignItems: 'center' } }}
        />
      )}

      <Drawer
        anchor="right"
        open={!!open}
        onClose={() => openOrder(null)}
        slotProps={{
          paper: { 'aria-label': 'Order details', sx: { width: { xs: '100%', md: 600 }, bgcolor: 'background.default' } },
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
                  {formatDate(open.createdAt)}, {formatRupees(open.amount)}
                </Typography>
                <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                  <StatusBadge status={open.orderStatus} />
                  <StatusBadge status={open.paymentStatus} />
                </Stack>
              </Box>
              <IconButton onClick={() => openOrder(null)} aria-label="Close order">
                <Close />
              </IconButton>
            </Stack>
            {/* The key resets the form after the order has changed. */}
            <OrderPanel key={`${open.id}-${open.orderStatus}-${open.paymentStatus}`} order={open} />
          </Box>
        )}
      </Drawer>
    </>
  );
}
