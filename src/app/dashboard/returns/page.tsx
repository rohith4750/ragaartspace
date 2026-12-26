'use client';

import React, { useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import StatusBadge from '@/components/orders/StatusBadge';
import { useNotify } from '@/components/providers/NotifyProvider';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { useAdminAction, useAdminOrders } from '@/hooks/useAdminOrders';
import { formatDate } from '@/lib/dates';
import { formatRupees, sumLines } from '@/lib/money';
import { orderNumber, RETURN_STATUS } from '@/lib/order-status';
import type { Order, ReturnRequest } from '@/types';

export default function AdminReturnsPage() {
  const { data: orders = [], isLoading, error } = useAdminOrders();
  const requests = orders
    .flatMap((order) => order.returnRequests.map((request) => ({ order, request })))
    .sort((a, b) => +new Date(b.request.createdAt) - +new Date(a.request.createdAt));

  return (
    <>
      <AdminPageHeader
        title="Returns"
        text="Approve a request, wait for the parcel, then complete it to send the refund."
      />

      {isLoading ? (
        <Skeleton variant="rounded" height={220} />
      ) : error ? (
        <Alert severity="error">Failed to load returns. Please refresh the page.</Alert>
      ) : requests.length === 0 ? (
        <Card sx={{ p: 4, textAlign: 'center' }}>No return requests.</Card>
      ) : (
        <Stack spacing={2}>
          {requests.map(({ order, request }) => (
            <ReturnCard key={request.id} order={order} request={request} />
          ))}
        </Stack>
      )}
    </>
  );
}

function ReturnCard({ order, request }: { order: Order; request: ReturnRequest }) {
  const action = useAdminAction();
  const notify = useNotify();
  const [note, setNote] = useState('');
  const [shouldRestock, setShouldRestock] = useState(true);
  const [isCompleting, setIsCompleting] = useState(false);

  const lines = request.items.flatMap(({ orderItemId, quantity }) => {
    const item = order.items.find(({ id }) => id === orderItemId);
    return item ? [{ ...item, quantity }] : [];
  });
  const refund = formatRupees(sumLines(lines));

  const send = (body: object, done: string) =>
    action.mutate(
      { url: `/api/returns/${request.id}`, body },
      {
        onSuccess: () => notify(done),
        onError: (error) => notify(error.message, 'error'),
        onSettled: () => setIsCompleting(false),
      }
    );

  return (
    <Card component="article" sx={{ p: 2 }}>
      <Stack spacing={2}>
        <Stack direction="row" spacing={2} sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <Typography variant="h6" component="h2">
              Order #{orderNumber(order.id)}, {order.customerName}
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              Requested on {formatDate(request.createdAt)}
            </Typography>
          </div>
          <StatusBadge status={request.status} />
        </Stack>

        <div>
          {lines.map((line) => (
            <Typography key={line.id}>
              {line.title} × {line.quantity} {line.finish && `(${line.finish})`}
            </Typography>
          ))}
        </div>
        <div>
          <Typography>
            <strong>Reason:</strong> {request.reason}
          </Typography>
          {request.details && <Typography sx={{ whiteSpace: 'pre-line' }}>{request.details}</Typography>}
        </div>
        <Typography>
          <strong>Refund for these items:</strong> {refund}
        </Typography>
        {request.adminNote && (
          <Typography>
            <strong>Your reply:</strong> {request.adminNote}
          </Typography>
        )}

        {action.error && <Alert severity="error">{action.error.message}</Alert>}

        {request.status === RETURN_STATUS.REQUESTED && (
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} sx={{ alignItems: { md: 'flex-start' } }}>
            <TextField
              label="Message to the customer"
              helperText="Needed if you reject."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              slotProps={{ htmlInput: { maxLength: 500 } }}
            />
            <Stack direction="row" spacing={1} sx={{ pt: { md: 0.75 } }}>
              <Button
                variant="contained"
                disabled={action.isPending}
                onClick={() => send({ action: 'approve', note }, 'Return approved')}
              >
                Approve
              </Button>
              <Button
                variant="outlined"
                color="error"
                disabled={action.isPending}
                onClick={() => send({ action: 'reject', note }, 'Return rejected')}
              >
                Reject
              </Button>
            </Stack>
          </Stack>
        )}

        {request.status === RETURN_STATUS.APPROVED && (
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ alignItems: { md: 'center' } }}>
            <FormControlLabel
              control={<Checkbox checked={shouldRestock} onChange={(e) => setShouldRestock(e.target.checked)} />}
              label="These can be sold again, so add them back to stock"
            />
            <Button variant="contained" disabled={action.isPending} onClick={() => setIsCompleting(true)}>
              Items received, refund {refund}
            </Button>
          </Stack>
        )}
      </Stack>

      <ConfirmDialog
        isOpen={isCompleting}
        title={`Refund ${refund} to ${order.customerName}?`}
        text="This can't be undone."
        action={`Refund ${refund}`}
        isBusy={action.isPending}
        onConfirm={() => send({ action: 'complete', restock: shouldRestock }, 'Return completed')}
        onClose={() => setIsCompleting(false)}
      />
    </Card>
  );
}
