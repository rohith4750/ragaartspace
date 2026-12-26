'use client';

import React, { useState } from 'react';
import Call from '@mui/icons-material/Call';
import DeleteOutlined from '@mui/icons-material/DeleteOutlined';
import Email from '@mui/icons-material/Email';
import WhatsApp from '@mui/icons-material/WhatsApp';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Divider from '@mui/material/Divider';
import Link from '@mui/material/Link';
import MenuItem from '@mui/material/MenuItem';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import StatusBadge from '@/components/orders/StatusBadge';
import { useNotify } from '@/components/providers/NotifyProvider';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { useAdminAction, useCustomOrders } from '@/hooks/useAdminOrders';
import { whatsappUrl } from '@/lib/contact';
import { formatDate } from '@/lib/dates';
import { CUSTOM_ORDER_STATUS, orderNumber } from '@/lib/order-status';
import type { CustomOrder } from '@/types';

export default function AdminCustomOrdersPage() {
  const { data: customOrders = [], isLoading, error } = useCustomOrders();

  return (
    <>
      <AdminPageHeader
        title="Custom orders"
        text="Requests from your website. Contact the customer to agree the price and the date."
      />

      {isLoading ? (
        <Skeleton variant="rounded" height={220} />
      ) : error ? (
        <Alert severity="error">Failed to load custom orders. Please refresh the page.</Alert>
      ) : customOrders.length === 0 ? (
        <Card sx={{ p: 4, textAlign: 'center' }}>No custom order requests yet.</Card>
      ) : (
        <Stack spacing={2}>
          {customOrders.map((customOrder) => (
            <CustomOrderCard key={customOrder.id} customOrder={customOrder} />
          ))}
        </Stack>
      )}
    </>
  );
}

function CustomOrderCard({ customOrder }: { customOrder: CustomOrder }) {
  const { kind, quantity, idea, size, neededBy, similarTo, customerName, phone, email } = customOrder;
  const url = `/api/custom-orders/${customOrder.id}`;
  const number = orderNumber(customOrder.id);

  const action = useAdminAction();
  const notify = useNotify();
  const [status, setStatus] = useState(customOrder.status);
  const [note, setNote] = useState(customOrder.note ?? '');
  const [isDeleting, setIsDeleting] = useState(false);
  const isChanged = status !== customOrder.status || note.trim() !== (customOrder.note ?? '');

  const details = [
    ['Size', size],
    ['Needed by', neededBy && formatDate(neededBy)],
    ['Similar to', similarTo],
  ].filter(([, value]) => value);
  const whatsapp = whatsappUrl(
    phone,
    `Hello ${customerName}, thank you for your custom order request #${number} at Raaga Artspace.`
  );

  const send = (change: Parameters<typeof action.mutate>[0], done: string) =>
    action.mutate(change, {
      onSuccess: () => notify(done),
      onError: (error) => notify(error.message, 'error'),
      onSettled: () => setIsDeleting(false),
    });

  return (
    <Card component="article" sx={{ p: 2 }}>
      <Stack spacing={2}>
        <Stack direction="row" spacing={2} sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <Typography variant="h6" component="h2">
              {kind} × {quantity}, {customerName}
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              #{number}, {formatDate(customOrder.createdAt)}
            </Typography>
          </div>
          <StatusBadge status={customOrder.status} />
        </Stack>

        <Typography sx={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{idea}</Typography>
        {details.length > 0 && (
          <div>
            {details.map(([label, value]) => (
              <Typography key={label}>
                <strong>{label}:</strong> {value}
              </Typography>
            ))}
          </div>
        )}

        {customOrder.photos.length > 0 && (
          <Stack direction="row" spacing={1.5} useFlexGap sx={{ flexWrap: 'wrap' }}>
            {customOrder.photos.map(({ id }, i) => (
              <Link key={id} href={`${url}/photos/${id}`} target="_blank" rel="noopener noreferrer">
                <Box
                  component="img"
                  src={`${url}/photos/${id}`}
                  alt={`Photo ${i + 1} from ${customerName}`}
                  sx={{ width: 104, height: 104, objectFit: 'cover', borderRadius: 1, display: 'block' }}
                />
              </Link>
            ))}
          </Stack>
        )}

        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
          {whatsapp && (
            <Button
              variant="outlined"
              color="success"
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              startIcon={<WhatsApp />}
            >
              WhatsApp
            </Button>
          )}
          <Button variant="outlined" href={`tel:${phone}`} startIcon={<Call />}>
            Call {phone}
          </Button>
          {email && (
            <Button
              variant="outlined"
              href={`mailto:${email}`}
              startIcon={<Email />}
              sx={{ whiteSpace: 'normal', overflowWrap: 'anywhere' }}
            >
              Email {email}
            </Button>
          )}
        </Stack>

        {action.error && <Alert severity="error">{action.error.message}</Alert>}

        <Divider />
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} sx={{ alignItems: { md: 'flex-start' } }}>
          <TextField
            select
            label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            sx={{ width: { md: 170 }, flexShrink: 0 }}
          >
            {Object.values(CUSTOM_ORDER_STATUS).map((name) => (
              <MenuItem key={name} value={name}>
                {name}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label="Private note"
            helperText="The customer does not see it."
            placeholder="e.g. the price and date you agreed"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            slotProps={{ htmlInput: { maxLength: 2000 } }}
          />
          <Stack direction="row" spacing={1} sx={{ pt: { md: 0.75 } }}>
            <Button
              variant="contained"
              loading={action.isPending && !isDeleting}
              disabled={action.isPending || !isChanged}
              onClick={() => send({ url, body: { status, note } }, 'Custom order saved')}
            >
              Save
            </Button>
            <Button
              color="error"
              startIcon={<DeleteOutlined />}
              disabled={action.isPending}
              onClick={() => setIsDeleting(true)}
            >
              Delete
            </Button>
          </Stack>
        </Stack>
      </Stack>

      <ConfirmDialog
        isOpen={isDeleting}
        title={`Delete the request from ${customerName}?`}
        text="Its photos are deleted too. This can't be undone."
        action="Delete"
        isBusy={action.isPending}
        onConfirm={() => send({ url, method: 'DELETE' }, 'Request deleted')}
        onClose={() => setIsDeleting(false)}
      />
    </Card>
  );
}
