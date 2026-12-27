'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Add from '@mui/icons-material/Add';
import Delete from '@mui/icons-material/Delete';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { DataGrid, type GridColDef } from '@mui/x-data-grid';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import { useNotify } from '@/components/providers/NotifyProvider';
import { formatDate } from '@/lib/dates';
import { formatRupees } from '@/lib/money';
import { sendJson } from '@/lib/send-json';

interface Coupon {
  id: string;
  code: string;
  discountType: 'percent' | 'flat';
  value: number;
  minOrderAmount: number;
  maxUses: number | null;
  usedCount: number;
  expiresAt: string | null;
  isActive: boolean;
  createdAt: string;
}

const EMPTY_FORM = {
  code: '',
  discountType: 'percent' as 'percent' | 'flat',
  value: '10',
  minOrderAmount: '0',
  maxUses: '',
  expiresAt: '',
};

export default function CouponsPage() {
  const queryClient = useQueryClient();
  const notify = useNotify();
  const [isOpen, setIsOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const { data: coupons = [], isLoading, error } = useQuery<Coupon[]>({
    queryKey: ['admin-coupons'],
    queryFn: async () => {
      const res = await fetch('/api/coupons');
      if (!res.ok) throw new Error('Failed to load coupons');
      return res.json();
    },
  });
  const reload = () => queryClient.invalidateQueries({ queryKey: ['admin-coupons'] });

  const createCoupon = useMutation({
    mutationFn: () =>
      sendJson('/api/coupons', {
        ...form,
        value: Number(form.value),
        minOrderAmount: Number(form.minOrderAmount) || 0,
        maxUses: form.maxUses ? Number(form.maxUses) : null,
        expiresAt: form.expiresAt || null,
      }),
    onSuccess: () => {
      reload();
      setIsOpen(false);
      notify('Coupon created');
    },
  });

  const toggleCoupon = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      sendJson(`/api/coupons/${id}`, { isActive }, 'PUT'),
    onSuccess: () => {
      reload();
      notify('Coupon updated');
    },
    onError: (err) => notify(err.message, 'error'),
  });

  const deleteCoupon = useMutation({
    mutationFn: (id: string) => sendJson(`/api/coupons/${id}`, {}, 'DELETE'),
    onSuccess: () => {
      reload();
      notify('Coupon deleted');
    },
    onError: (err) => notify(err.message, 'error'),
  });

  const columns: GridColDef<Coupon>[] = [
    {
      field: 'code',
      headerName: 'Code',
      width: 160,
      renderCell: ({ value }) => <Typography sx={{ fontWeight: 700, fontFamily: 'monospace' }}>{value}</Typography>,
    },
    {
      field: 'value',
      headerName: 'Discount',
      width: 130,
      valueGetter: (_, row) => (row.discountType === 'percent' ? `${row.value}% off` : `${formatRupees(row.value)} off`),
    },
    {
      field: 'minOrderAmount',
      headerName: 'Min order',
      width: 120,
      renderCell: ({ value }) => (value > 0 ? formatRupees(value) : 'None'),
    },
    {
      field: 'usedCount',
      headerName: 'Uses',
      width: 110,
      valueGetter: (_, row) => (row.maxUses ? `${row.usedCount} / ${row.maxUses}` : String(row.usedCount)),
    },
    {
      field: 'expiresAt',
      headerName: 'Expires',
      width: 160,
      valueGetter: (_, row) => (row.expiresAt ? formatDate(row.expiresAt) : 'Never'),
    },
    {
      field: 'isActive',
      headerName: 'Active',
      width: 90,
      renderCell: ({ row }) => (
        <Switch
          checked={row.isActive}
          disabled={toggleCoupon.isPending}
          onChange={(e) => toggleCoupon.mutate({ id: row.id, isActive: e.target.checked })}
          slotProps={{ input: { 'aria-label': `Toggle ${row.code}` } }}
        />
      ),
    },
    {
      field: 'actions',
      headerName: 'Delete',
      width: 80,
      align: 'right',
      headerAlign: 'right',
      sortable: false,
      filterable: false,
      disableExport: true,
      renderCell: ({ row }) => (
        <Tooltip title="Delete">
          <IconButton
            color="error"
            onClick={() => deleteCoupon.mutate(row.id)}
            aria-label={`Delete ${row.code}`}
          >
            <Delete />
          </IconButton>
        </Tooltip>
      ),
    },
  ];

  return (
    <>
      <AdminPageHeader
        title="Coupons"
        text="Create discount codes for launches and festivals. (Storefront checkout redemption can be turned on next.)"
      >
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => {
            setForm(EMPTY_FORM);
            createCoupon.reset();
            setIsOpen(true);
          }}
        >
          New coupon
        </Button>
      </AdminPageHeader>

      {error ? (
        <Alert severity="error">Failed to load coupons. Please refresh the page.</Alert>
      ) : (
        <DataGrid
          rows={coupons}
          columns={columns}
          loading={isLoading}
          autoHeight
          disableRowSelectionOnClick
          pageSizeOptions={[10, 25, 50]}
          initialState={{ pagination: { paginationModel: { pageSize: 25 } } }}
          localeText={{ noRowsLabel: 'No coupons created yet.' }}
        />
      )}

      <Dialog
        open={isOpen}
        onClose={() => !createCoupon.isPending && setIsOpen(false)}
        fullWidth
        maxWidth="xs"
        slotProps={{
          paper: {
            component: 'form',
            onSubmit: (e: React.FormEvent) => {
              e.preventDefault();
              createCoupon.mutate();
            },
          } as object,
        }}
      >
        <DialogTitle>New coupon</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {createCoupon.error && <Alert severity="error">{createCoupon.error.message}</Alert>}
            <TextField
              label="Code"
              required
              placeholder="DIWALI10"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
            />
            <TextField
              select
              label="Type"
              value={form.discountType}
              onChange={(e) => setForm({ ...form, discountType: e.target.value as 'percent' | 'flat' })}
            >
              <MenuItem value="percent">Percent (%)</MenuItem>
              <MenuItem value="flat">Flat amount (₹)</MenuItem>
            </TextField>
            <TextField
              label={form.discountType === 'percent' ? 'Discount (%)' : 'Discount (₹)'}
              type="number"
              required
              value={form.value}
              onChange={(e) => setForm({ ...form, value: e.target.value })}
            />
            <TextField
              label="Minimum order (₹)"
              type="number"
              value={form.minOrderAmount}
              onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })}
            />
            <TextField
              label="Max uses (optional)"
              type="number"
              value={form.maxUses}
              onChange={(e) => setForm({ ...form, maxUses: e.target.value })}
            />
            <TextField
              label="Expiry date (optional)"
              type="date"
              slotProps={{ inputLabel: { shrink: true } }}
              value={form.expiresAt}
              onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button color="inherit" onClick={() => setIsOpen(false)} disabled={createCoupon.isPending}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" loading={createCoupon.isPending}>
            Create
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
