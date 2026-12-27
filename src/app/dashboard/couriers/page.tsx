'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Add from '@mui/icons-material/Add';
import CheckCircle from '@mui/icons-material/CheckCircle';
import Delete from '@mui/icons-material/Delete';
import Edit from '@mui/icons-material/Edit';
import OpenInNew from '@mui/icons-material/OpenInNew';
import Star from '@mui/icons-material/Star';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormControlLabel from '@mui/material/FormControlLabel';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { DataGrid, type GridColDef } from '@mui/x-data-grid';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import { useNotify } from '@/components/providers/NotifyProvider';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { sendJson } from '@/lib/send-json';

interface CourierPartner {
  id: string;
  name: string;
  code: string;
  trackingUrlTemplate: string | null;
  pickupAddress: string | null;
  contactName: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  accountId: string | null;
  apiEnvKey: string | null;
  codSupported: boolean;
  isDefault: boolean;
  isActive: boolean;
  notes: string | null;
}

const PRESETS = [
  {
    name: 'Shiprocket',
    code: 'shiprocket',
    trackingUrlTemplate: 'https://shiprocket.co/tracking/{trackingId}',
    apiEnvKey: 'SHIPROCKET_EMAIL',
  },
  {
    name: 'Delhivery',
    code: 'delhivery',
    trackingUrlTemplate: 'https://www.delhivery.com/track/package/{trackingId}',
    apiEnvKey: 'DELHIVERY_API_TOKEN',
  },
  {
    name: 'Blue Dart',
    code: 'bluedart',
    trackingUrlTemplate: 'https://www.bluedart.com/tracking?trackno={trackingId}',
    apiEnvKey: 'BLUEDART_API_KEY',
  },
  {
    name: 'DTDC',
    code: 'dtdc',
    trackingUrlTemplate: 'https://www.dtdc.in/trace.asp?strCnno={trackingId}',
    apiEnvKey: 'DTDC_API_KEY',
  },
  {
    name: 'Xpressbees',
    code: 'xpressbees',
    trackingUrlTemplate: 'https://www.xpressbees.com/shipment/tracking?awbNo={trackingId}',
    apiEnvKey: 'XPRESSBEES_API_KEY',
  },
  {
    name: 'Speed Post',
    code: 'indiapost',
    trackingUrlTemplate: 'https://www.indiapost.gov.in/',
    apiEnvKey: '',
  },
  {
    name: 'FedEx',
    code: 'fedex',
    trackingUrlTemplate: 'https://www.fedex.com/apps/fedextrack/?tracknumbers={trackingId}',
    apiEnvKey: 'FEDEX_API_KEY',
  },
];

const EMPTY_FORM = {
  name: '',
  code: 'custom',
  trackingUrlTemplate: '',
  pickupAddress: '',
  contactName: '',
  contactPhone: '',
  contactEmail: '',
  accountId: '',
  apiEnvKey: '',
  codSupported: false,
  isDefault: false,
  isActive: true,
  notes: '',
};

const STEPS = [
  '1. Register & complete KYC with Shiprocket / Delhivery / courier.',
  '2. Add your studio pickup address in their dashboard.',
  '3. Onboard the courier below so it appears in Orders & Shipments.',
  '4. Store API secrets only in Vercel Environment Variables (never here).',
];

export default function CouriersPage() {
  const queryClient = useQueryClient();
  const notify = useNotify();
  const [isOpen, setIsOpen] = useState(false);
  const [editing, setEditing] = useState<CourierPartner | null>(null);
  const [deleting, setDeleting] = useState<CourierPartner | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const { data: couriers = [], isLoading, error } = useQuery<CourierPartner[]>({
    queryKey: ['admin-couriers'],
    queryFn: async () => {
      const res = await fetch('/api/couriers');
      if (!res.ok) throw new Error('Failed to load couriers');
      return res.json();
    },
  });
  const reload = () => queryClient.invalidateQueries({ queryKey: ['admin-couriers'] });

  const saveCourier = useMutation({
    mutationFn: () =>
      editing
        ? sendJson(`/api/couriers/${editing.id}`, form, 'PUT')
        : sendJson('/api/couriers', form, 'POST'),
    onSuccess: () => {
      reload();
      setIsOpen(false);
      notify(editing ? 'Courier updated' : 'Courier onboarded');
    },
  });

  const toggleActive = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      sendJson(`/api/couriers/${id}`, { isActive }, 'PUT'),
    onSuccess: () => {
      reload();
      notify('Courier status updated');
    },
    onError: (err) => notify(err.message, 'error'),
  });

  const makeDefault = useMutation({
    mutationFn: (id: string) => sendJson(`/api/couriers/${id}`, { isDefault: true, isActive: true }, 'PUT'),
    onSuccess: () => {
      reload();
      notify('Default courier updated');
    },
    onError: (err) => notify(err.message, 'error'),
  });

  const deleteCourier = useMutation({
    mutationFn: (id: string) => sendJson(`/api/couriers/${id}`, {}, 'DELETE'),
    onSuccess: () => {
      reload();
      setDeleting(null);
      notify('Courier removed');
    },
    onError: (err) => notify(err.message, 'error'),
  });

  const openNew = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    saveCourier.reset();
    setIsOpen(true);
  };

  const openEdit = (partner: CourierPartner) => {
    setEditing(partner);
    setForm({
      name: partner.name,
      code: partner.code,
      trackingUrlTemplate: partner.trackingUrlTemplate ?? '',
      pickupAddress: partner.pickupAddress ?? '',
      contactName: partner.contactName ?? '',
      contactPhone: partner.contactPhone ?? '',
      contactEmail: partner.contactEmail ?? '',
      accountId: partner.accountId ?? '',
      apiEnvKey: partner.apiEnvKey ?? '',
      codSupported: partner.codSupported,
      isDefault: partner.isDefault,
      isActive: partner.isActive,
      notes: partner.notes ?? '',
    });
    saveCourier.reset();
    setIsOpen(true);
  };

  const columns: GridColDef<CourierPartner>[] = [
    {
      field: 'name',
      headerName: 'Courier',
      flex: 1,
      minWidth: 160,
      renderCell: ({ row }) => (
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Typography sx={{ fontWeight: 700 }}>{row.name}</Typography>
          {row.isDefault && <Chip size="small" color="primary" icon={<Star />} label="Default" />}
        </Stack>
      ),
    },
    {
      field: 'trackingUrlTemplate',
      headerName: 'Tracking',
      width: 140,
      renderCell: ({ value }) =>
        value ? (
          <Link
            href={String(value).replace('{trackingId}', '')}
            target="_blank"
            rel="noopener noreferrer"
            sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}
          >
            Portal
            <OpenInNew sx={{ fontSize: 15 }} />
          </Link>
        ) : (
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            —
          </Typography>
        ),
    },
    {
      field: 'contactName',
      headerName: 'Support contact',
      flex: 1,
      minWidth: 170,
      renderCell: ({ row }) =>
        row.contactName || row.contactPhone ? (
          <Box>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {row.contactName || 'Support'}
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              {[row.contactPhone, row.contactEmail].filter(Boolean).join(' · ')}
            </Typography>
          </Box>
        ) : (
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            —
          </Typography>
        ),
    },
    {
      field: 'accountId',
      headerName: 'Account / API Env',
      width: 190,
      renderCell: ({ row }) =>
        row.accountId || row.apiEnvKey ? (
          <Box>
            {row.accountId && <Typography variant="body2">{row.accountId}</Typography>}
            {row.apiEnvKey && (
              <Typography variant="caption" sx={{ fontFamily: 'monospace', color: 'text.secondary' }}>
                {row.apiEnvKey}
              </Typography>
            )}
          </Box>
        ) : (
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            Manual
          </Typography>
        ),
    },
    {
      field: 'codSupported',
      headerName: 'COD',
      width: 80,
      renderCell: ({ value }) => <Chip size="small" label={value ? 'Yes' : 'No'} variant="outlined" />,
    },
    {
      field: 'isActive',
      headerName: 'Active',
      width: 80,
      renderCell: ({ row }) => (
        <Switch
          checked={row.isActive}
          disabled={toggleActive.isPending}
          onChange={(e) => toggleActive.mutate({ id: row.id, isActive: e.target.checked })}
          slotProps={{ input: { 'aria-label': `Toggle ${row.name}` } }}
        />
      ),
    },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 170,
      align: 'right',
      headerAlign: 'right',
      sortable: false,
      filterable: false,
      disableExport: true,
      renderCell: ({ row }) => (
        <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', justifyContent: 'flex-end', width: '100%' }}>
          {!row.isDefault && (
            <Tooltip title="Set as default">
              <IconButton size="small" onClick={() => makeDefault.mutate(row.id)} aria-label={`Make ${row.name} default`}>
                <Star fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
          <Tooltip title="Edit">
            <IconButton size="small" onClick={() => openEdit(row)} aria-label={`Edit ${row.name}`}>
              <Edit fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Remove">
            <IconButton size="small" color="error" onClick={() => setDeleting(row)} aria-label={`Remove ${row.name}`}>
              <Delete fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      ),
    },
  ];

  const field = (name: keyof typeof EMPTY_FORM) => ({
    fullWidth: true,
    value: String(form[name] ?? ''),
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [name]: e.target.value }),
  });

  return (
    <>
      <AdminPageHeader
        title="Courier onboarding"
        text="Onboard shipping partners, pickup details, tracking templates and support contacts."
      >
        <Button variant="contained" startIcon={<Add />} onClick={openNew}>
          Onboard courier
        </Button>
      </AdminPageHeader>

      <Card sx={{ p: 2, mb: 2 }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
          Onboarding checklist
        </Typography>
        <Grid container spacing={1}>
          {STEPS.map((step) => (
            <Grid key={step} size={{ xs: 12, md: 6 }}>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <CheckCircle fontSize="small" color="success" />
                <Typography variant="body2">{step}</Typography>
              </Stack>
            </Grid>
          ))}
        </Grid>
      </Card>

      {error ? (
        <Alert severity="error">Failed to load couriers. Please refresh the page.</Alert>
      ) : (
        <DataGrid
          rows={couriers}
          columns={columns}
          loading={isLoading}
          autoHeight
          showToolbar
          disableRowSelectionOnClick
          getRowHeight={() => 'auto'}
          pageSizeOptions={[10, 25, 50]}
          initialState={{ pagination: { paginationModel: { pageSize: 25 } } }}
          localeText={{ noRowsLabel: 'No couriers onboarded yet. Click "Onboard courier" to add Shiprocket, Delhivery, Blue Dart, etc.' }}
        />
      )}

      <Dialog
        open={isOpen}
        onClose={(_, reason) => reason !== 'backdropClick' && !saveCourier.isPending && setIsOpen(false)}
        fullWidth
        maxWidth="sm"
        slotProps={{
          paper: {
            component: 'form',
            onSubmit: (e: React.FormEvent) => {
              e.preventDefault();
              saveCourier.mutate();
            },
          } as object,
        }}
      >
        <DialogTitle>{editing ? `Edit ${editing.name}` : 'Onboard courier partner'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {saveCourier.error && <Alert severity="error">{saveCourier.error.message}</Alert>}

            {!editing && (
              <Box>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, display: 'block', mb: 0.75 }}>
                  Quick presets
                </Typography>
                <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap' }}>
                  {PRESETS.map((preset) => (
                    <Chip
                      key={preset.code}
                      size="small"
                      label={preset.name}
                      variant={form.name === preset.name ? 'filled' : 'outlined'}
                      color={form.name === preset.name ? 'primary' : 'default'}
                      onClick={() =>
                        setForm({
                          ...form,
                          name: preset.name,
                          code: preset.code,
                          trackingUrlTemplate: preset.trackingUrlTemplate,
                          apiEnvKey: preset.apiEnvKey,
                        })
                      }
                    />
                  ))}
                </Stack>
              </Box>
            )}

            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 7 }}>
                <TextField label="Courier name" required {...field('name')} />
              </Grid>
              <Grid size={{ xs: 12, sm: 5 }}>
                <TextField label="Account / Pickup ID" placeholder="e.g. Primary / Client ID" {...field('accountId')} />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField
                  label="Tracking URL template"
                  placeholder="https://www.delhivery.com/track/package/{trackingId}"
                  helperText="Use {trackingId} where the tracking number goes."
                  {...field('trackingUrlTemplate')}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField label="Contact person" {...field('contactName')} />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField label="Support phone" {...field('contactPhone')} />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField label="Support email" type="email" {...field('contactEmail')} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Vercel API env key name" placeholder="SHIPROCKET_EMAIL" helperText="Name only — never paste secrets here." {...field('apiEnvKey')} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Pickup address (optional)" {...field('pickupAddress')} />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField label="Rate card / cutoff notes" multiline minRows={2} {...field('notes')} />
              </Grid>
            </Grid>

            <Stack direction="row" spacing={2} useFlexGap sx={{ flexWrap: 'wrap' }}>
              <FormControlLabel
                control={
                  <Switch
                    checked={form.codSupported}
                    onChange={(e) => setForm({ ...form, codSupported: e.target.checked })}
                  />
                }
                label="COD supported"
              />
              <FormControlLabel
                control={
                  <Switch
                    checked={form.isDefault}
                    onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
                  />
                }
                label="Default courier"
              />
              <FormControlLabel
                control={
                  <Switch
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  />
                }
                label="Active"
              />
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button color="inherit" onClick={() => setIsOpen(false)} disabled={saveCourier.isPending}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" loading={saveCourier.isPending}>
            {editing ? 'Save changes' : 'Onboard courier'}
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        isOpen={!!deleting}
        title="Remove this courier?"
        text={`${deleting?.name} will be removed from your onboarding list. Past shipments keep their tracking info.`}
        action="Remove"
        isBusy={deleteCourier.isPending}
        onConfirm={() => deleting && deleteCourier.mutate(deleting.id)}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}
