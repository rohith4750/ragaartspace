'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import MenuItem from '@mui/material/MenuItem';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import { useNotify } from '@/components/providers/NotifyProvider';
import { INDIAN_STATES } from '@/lib/pincode';
import { sendJson } from '@/lib/send-json';

interface ShopSettingsForm {
  legalName: string;
  address: string;
  state: string;
  whatsapp: string;
  gstin: string;
  hsnCode: string;
  gstRate: string;
  announcementText: string;
  freeShippingAbove: string;
  shippingFee: string;
}

function toForm(data?: Record<string, unknown>): ShopSettingsForm {
  return {
    legalName: String(data?.legalName ?? 'Raaga Artspace'),
    address: String(data?.address ?? ''),
    state: String(data?.state ?? ''),
    whatsapp: String(data?.whatsapp ?? ''),
    gstin: String(data?.gstin ?? ''),
    hsnCode: String(data?.hsnCode ?? ''),
    gstRate: data?.gstRate === null || data?.gstRate === undefined ? '' : String(data.gstRate),
    announcementText: String(data?.announcementText ?? ''),
    freeShippingAbove:
      data?.freeShippingAbove === null || data?.freeShippingAbove === undefined
        ? ''
        : String(data.freeShippingAbove),
    shippingFee: String(data?.shippingFee ?? 0),
  };
}

export default function ShopSettingsPage() {
  const queryClient = useQueryClient();
  const notify = useNotify();
  const [draft, setDraft] = useState<Partial<ShopSettingsForm>>({});

  const { data, isLoading, error } = useQuery<Record<string, unknown>>({
    queryKey: ['admin-settings'],
    queryFn: async () => {
      const res = await fetch('/api/settings');
      if (!res.ok) throw new Error('Failed to load settings');
      return res.json();
    },
  });

  const form: ShopSettingsForm = { ...toForm(data), ...draft };

  const saveSettings = useMutation({
    mutationFn: () => sendJson('/api/settings', form, 'PUT'),
    onSuccess: () => {
      setDraft({});
      queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
      notify('Shop settings saved');
    },
    onError: (err) => notify(err.message, 'error'),
  });

  const field = (name: keyof ShopSettingsForm) => ({
    fullWidth: true,
    value: form[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      setDraft((current) => ({ ...current, [name]: e.target.value })),
  });

  return (
    <>
      <AdminPageHeader
        title="Shop settings"
        text="Manage your studio details, GST info, shipping defaults and announcement banner."
      />

      {error ? (
        <Alert severity="error">Failed to load shop settings. Please refresh the page.</Alert>
      ) : isLoading ? (
        <Skeleton variant="rounded" height={360} />
      ) : (
        <Card
          component="form"
          onSubmit={(e) => {
            e.preventDefault();
            saveSettings.mutate();
          }}
          sx={{ p: 3, maxWidth: 820 }}
        >
          <Stack spacing={3}>
            <Typography variant="h6">Business & contact</Typography>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Legal shop name" required {...field('legalName')} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="WhatsApp number (10 digits)" {...field('whatsapp')} />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField label="Studio address" multiline minRows={2} {...field('address')} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField select label="State" {...field('state')}>
                  <MenuItem value="">Not set</MenuItem>
                  {INDIAN_STATES.map((state) => (
                    <MenuItem key={state} value={state}>
                      {state}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
            </Grid>

            <Typography variant="h6">GST / Invoice</Typography>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField label="GSTIN" {...field('gstin')} />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField label="HSN code" {...field('hsnCode')} />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField label="GST rate (%)" type="number" {...field('gstRate')} />
              </Grid>
            </Grid>

            <Typography variant="h6">Shipping & banner</Typography>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Flat shipping fee (₹)" type="number" {...field('shippingFee')} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Free shipping above (₹)" type="number" {...field('freeShippingAbove')} />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField
                  label="Announcement banner text"
                  placeholder="Free delivery on all orders this week!"
                  {...field('announcementText')}
                />
              </Grid>
            </Grid>

            <Stack direction="row" sx={{ justifyContent: 'flex-end' }}>
              <Button type="submit" variant="contained" loading={saveSettings.isPending}>
                Save settings
              </Button>
            </Stack>
          </Stack>
        </Card>
      )}
    </>
  );
}
