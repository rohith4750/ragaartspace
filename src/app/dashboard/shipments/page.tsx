'use client';

import React, { useState } from 'react';
import NextLink from 'next/link';
import { useSession } from 'next-auth/react';
import Edit from '@mui/icons-material/Edit';
import OpenInNew from '@mui/icons-material/OpenInNew';
import Alert from '@mui/material/Alert';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip, { type ChipProps } from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import Link from '@mui/material/Link';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import { DataGrid, type GridColDef } from '@mui/x-data-grid';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import { useNotify } from '@/components/providers/NotifyProvider';
import { useAdminAction, useAdminOrders, useCourierNames } from '@/hooks/useAdminOrders';
import { courierTrackingUrl } from '@/lib/couriers';
import { DISPATCHED_STATUSES, ORDER_STATUS, orderNumber } from '@/lib/order-status';
import { canOpen } from '@/lib/roles';
import { Order, Shipment } from '@/types';

// Extended type to include parent order
interface ExtendedShipment extends Shipment {
  order: Order;
}

const STATUSES = ['Shipped', 'In Transit', 'Out For Delivery', 'Delivered', 'Failed'];

const COLOURS: Record<string, ChipProps['color']> = {
  Delivered: 'success',
  Failed: 'error',
  'Out For Delivery': 'secondary',
  'In Transit': 'info',
};

const asDate = (value?: string | Date | null) => (value ? new Date(value) : null);
const showDate = (value: Date | null) => value?.toLocaleDateString('en-IN') ?? '';

export default function AdminShipmentsPage() {
  const { data: orders = [], isLoading, error } = useAdminOrders();
  const courierNames = useCourierNames();
  const updateShipment = useAdminAction();
  const notify = useNotify();
  const canSeeOrders = canOpen('/dashboard/orders', useSession().data?.user?.role);
  const isPhone = useMediaQuery(useTheme().breakpoints.down('md'));
  const [filterStatus, setFilterStatus] = useState('All');

  const [editing, setEditing] = useState<ExtendedShipment | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [status, setStatus] = useState('');
  const [courier, setCourier] = useState('');
  const [trackingId, setTrackingId] = useState('');

  // Only orders that have really left the studio
  const allShipments: ExtendedShipment[] = orders
    .filter((order) => DISPATCHED_STATUSES.includes(order.orderStatus))
    .flatMap((order) => order.shipments.map((shipment) => ({ ...shipment, order })));
  const shipments = allShipments.filter(
    (shipment) => filterStatus === 'All' || shipment.currentStatus === filterStatus
  );

  const handleEdit = (shipment: ExtendedShipment) => {
    setEditing(shipment);
    setStatus(shipment.currentStatus);
    setCourier(shipment.courierPartner);
    setTrackingId(shipment.trackingId);
    updateShipment.reset();
    setIsEditOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    updateShipment.mutate(
      {
        url: `/api/orders/${editing.order.id}`,
        body: { shipmentStatus: status, courierPartner: courier, trackingId },
      },
      {
        onSuccess: () => {
          setIsEditOpen(false);
          notify('Shipment saved');
        },
      }
    );
  };

  const trackingLink = (row: ExtendedShipment) => (
    <Link
      href={courierTrackingUrl(row.courierPartner, row.trackingId)}
      target="_blank"
      rel="noopener noreferrer"
      title="Open the page of the courier"
      sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, overflowWrap: 'anywhere' }}
    >
      {row.trackingId}
      <OpenInNew sx={{ fontSize: 16 }} />
    </Link>
  );

  const statusChip = (row: ExtendedShipment) => (
    <Chip size="small" label={row.currentStatus.replace('_', ' ')} color={COLOURS[row.currentStatus] ?? 'warning'} />
  );

  const columns: GridColDef<ExtendedShipment>[] = [
    {
      field: 'id',
      headerName: 'Shipment',
      width: 110,
      renderCell: ({ row }) => `#${orderNumber(row.id)}`,
    },
    {
      field: 'order',
      headerName: 'Order',
      width: 110,
      // The whole number, so that a search for any part of it works.
      valueGetter: (_, row) => row.order.id,
      renderCell: ({ row }) =>
        canSeeOrders ? (
          <Link component={NextLink} href={`/dashboard/orders?order=${row.order.id}`}>
            #{orderNumber(row.order.id)}
          </Link>
        ) : (
          `#${orderNumber(row.order.id)}`
        ),
    },
    {
      field: 'customer',
      headerName: 'Customer',
      flex: 1,
      minWidth: 160,
      valueGetter: (_, row) => row.order.customerName,
      renderCell: ({ row }) => (
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontWeight: 600, lineHeight: 1.3 }}>{row.order.customerName}</Typography>
          <Typography variant="body2" noWrap sx={{ color: 'text.secondary' }} title={row.order.address}>
            {row.order.address}
          </Typography>
          {isPhone && (
            <Stack spacing={0.5} sx={{ alignItems: 'flex-start', mt: 0.5 }}>
              <Typography variant="body2" component="div">
                {row.courierPartner}, {trackingLink(row)}
              </Typography>
              {statusChip(row)}
            </Stack>
          )}
        </Box>
      ),
    },
    { field: 'courierPartner', headerName: 'Courier', width: 120 },
    {
      field: 'trackingId',
      headerName: 'Tracking number',
      width: 170,
      renderCell: ({ row }) => trackingLink(row),
    },
    {
      field: 'currentStatus',
      headerName: 'Status',
      width: 150,
      renderCell: ({ row }) => statusChip(row),
    },
    {
      field: 'shippedAt',
      headerName: 'Shipped',
      type: 'date',
      width: 110,
      valueGetter: (value: Shipment['shippedAt']) => asDate(value),
      valueFormatter: showDate,
    },
    {
      field: 'deliveredAt',
      headerName: 'Delivered',
      type: 'date',
      width: 110,
      valueGetter: (value: Shipment['deliveredAt']) => asDate(value),
      valueFormatter: showDate,
    },
    {
      field: 'actions',
      headerName: 'Edit',
      width: 70,
      align: 'right',
      headerAlign: 'right',
      sortable: false,
      filterable: false,
      disableExport: true,
      renderCell: ({ row }) =>
        row.order.orderStatus !== ORDER_STATUS.RETURNED && (
          <Tooltip title="Edit">
            <IconButton onClick={() => handleEdit(row)} aria-label={`Edit the shipment of ${row.order.customerName}`}>
              <Edit />
            </IconButton>
          </Tooltip>
        ),
    },
  ];

  return (
    <>
      <AdminPageHeader title="Shipments" text="Every parcel you sent, with its courier and tracking number." />

      <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: 'wrap', mb: 2 }}>
        {['All', ...STATUSES].map((name) => (
          <Chip
            key={name}
            label={name}
            onClick={() => setFilterStatus(name)}
            aria-pressed={filterStatus === name}
            color={filterStatus === name ? 'primary' : 'default'}
            variant={filterStatus === name ? 'filled' : 'outlined'}
          />
        ))}
      </Stack>

      {error ? (
        <Alert severity="error">Failed to load shipments. Please refresh the page.</Alert>
      ) : (
        <DataGrid
          // Starts again with the columns that fit when the screen changes.
          key={String(isPhone)}
          rows={shipments}
          columns={columns}
          loading={isLoading}
          showToolbar
          disableRowSelectionOnClick
          getRowHeight={() => 'auto'}
          pageSizeOptions={[10, 25, 50, 100]}
          initialState={{
            pagination: { paginationModel: { pageSize: 25 } },
            columns: {
              columnVisibilityModel: isPhone
                ? {
                    id: false,
                    order: false,
                    courierPartner: false,
                    trackingId: false,
                    currentStatus: false,
                    shippedAt: false,
                    deliveredAt: false,
                  }
                : { id: false },
            },
            // The search also looks in columns that are hidden.
            filter: { filterModel: { items: [], quickFilterExcludeHiddenColumns: false } },
          }}
          slotProps={{ toolbar: { csvOptions: { fileName: 'shipments', allColumns: true } } }}
          localeText={{ noRowsLabel: 'No shipments here.' }}
          sx={{ '& .MuiDataGrid-cell': { display: 'flex', alignItems: 'center', py: 0.75 }, minHeight: 240 }}
        />
      )}

      <Dialog
        open={isEditOpen}
        onClose={() => !updateShipment.isPending && setIsEditOpen(false)}
        fullWidth
        maxWidth="xs"
        aria-labelledby="shipment-title"
        slotProps={{ paper: { component: 'form', onSubmit: handleSave } as object }}
      >
        <DialogTitle id="shipment-title">Parcel for {editing?.order.customerName}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {updateShipment.error && <Alert severity="error">{updateShipment.error.message}</Alert>}
            <Autocomplete
              freeSolo
              options={courierNames}
              inputValue={courier}
              onInputChange={(_, value) => setCourier(value)}
              renderInput={(params) => <TextField {...params} label="Courier" required />}
            />
            <TextField
              label="Tracking number"
              required
              value={trackingId}
              onChange={(e) => setTrackingId(e.target.value)}
            />
            <TextField select label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
              {/* An older shipment may have a status that is no longer in the list. */}
              {[...new Set([...STATUSES, status])].map((name) => (
                <MenuItem key={name} value={name}>
                  {name}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button color="inherit" onClick={() => setIsEditOpen(false)} disabled={updateShipment.isPending}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" loading={updateShipment.isPending}>
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
