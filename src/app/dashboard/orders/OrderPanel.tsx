'use client';

import React, { useState } from 'react';
import { useSession } from 'next-auth/react';
import Alert from '@mui/material/Alert';
import Autocomplete from '@mui/material/Autocomplete';
import Avatar from '@mui/material/Avatar';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import StatusBadge from '@/components/orders/StatusBadge';
import { useNotify } from '@/components/providers/NotifyProvider';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import NextLink from '@/components/ui/NextLink';
import { IS_ADMIN_ONLY } from '@/lib/site';
import { useAdminAction, useCourierNames } from '@/hooks/useAdminOrders';
import { formatDate } from '@/lib/dates';
import { formatRupees, toPaise, toRupees } from '@/lib/money';
import {
  CANCELLABLE_STATUSES,
  DISPATCHED_STATUSES,
  FULFILMENT_STATUSES,
  isPaid,
  netRevenue,
  ORDER_STATUS,
  PAYMENT_STATUS,
  REFUND_STATUS,
} from '@/lib/order-status';
import type { Order } from '@/types';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card component="section" sx={{ p: 2 }}>
      <Typography variant="h6" component="h3" sx={{ mb: 2 }}>
        {title}
      </Typography>
      {children}
    </Card>
  );
}

/** Everything about one order. Only admins can do what moves money. */
export default function OrderPanel({ order }: { order: Order }) {
  const action = useAdminAction();
  const courierNames = useCourierNames();
  const isAdmin = useSession().data?.user?.role === 'ADMIN';
  const notify = useNotify();
  const url = `/api/orders/${order.id}`;

  const wasDispatched = DISPATCHED_STATUSES.includes(order.orderStatus);
  const shipment = wasDispatched ? order.shipments[0] : undefined;
  const [orderStatus, setOrderStatus] = useState(order.orderStatus);
  const [courierPartner, setCourierPartner] = useState(shipment?.courierPartner ?? '');
  const [trackingId, setTrackingId] = useState(shipment?.trackingId ?? '');
  /** The question on screen. For a refund it is the id of the refund. */
  const [asking, setAsking] = useState<'paid' | 'cancel' | { refundId: string } | null>(null);
  const [reason, setReason] = useState('Out of stock');
  const [rzpInfo, setRzpInfo] = useState<{
    method: string;
    detail: string | null;
    fee: number;
    tax: number;
    netSettlement: number;
    status: string;
  } | null>(null);
  const [rzpLoading, setRzpLoading] = useState(false);
  const [rzpError, setRzpError] = useState('');

  const loadRazorpayDetails = async () => {
    setRzpError('');
    setRzpLoading(true);
    try {
      const response = await fetch(`/api/payments/${order.id}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || 'Could not load Razorpay details');
      setRzpInfo(data);
    } catch (error) {
      setRzpError(error instanceof Error ? error.message : 'Could not load Razorpay details');
    } finally {
      setRzpLoading(false);
    }
  };

  const phoneDigits = order.phone.replace(/\D/g, '');
  const whatsappNumber = phoneDigits.length === 10 ? `91${phoneDigits}` : phoneDigits;
  const whatsappMessage = encodeURIComponent(
    `Hi ${order.customerName}, we noticed your Raaga Artspace order #${order.id.slice(0, 8).toUpperCase()} (${formatRupees(order.amount)}) wasn't completed. Let us know if you need any help finishing your order!`
  );

  const wasPaid = isPaid(order.paymentStatus);
  const canUpdate =
    FULFILMENT_STATUSES.includes(order.orderStatus) &&
    wasPaid &&
    order.paymentStatus !== PAYMENT_STATUS.REFUNDED;
  const canMarkPaid = isAdmin && !wasPaid && order.orderStatus !== ORDER_STATUS.CANCELLED;
  const needsCourier = DISPATCHED_STATUSES.includes(orderStatus);

  const send = (change: Parameters<typeof action.mutate>[0], done: string) =>
    action.mutate(change, {
      onSuccess: () => notify(done),
      onError: (error) => notify(error.message, 'error'),
      onSettled: () => setAsking(null),
    });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    send({ url, body: { orderStatus, ...(needsCourier && { courierPartner, trackingId }) } }, 'Order saved');
  };

  const handleRefund = (refundId: string, refundAction: 'retry' | 'mark-done') =>
    send(
      { url: `/api/refunds/${refundId}`, body: { action: refundAction } },
      refundAction === 'retry' ? 'The refund was sent again' : 'Refund marked as done'
    );

  return (
    <Stack spacing={1.5}>
      {action.error && <Alert severity="error">{action.error.message}</Alert>}

      <Section title="Items to pack">
        <Stack spacing={1.5}>
          {order.items.map((item) => (
            <Stack key={item.id} direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
              <Avatar variant="rounded" src={item.imageUrl} alt="" sx={{ width: 56, height: 56 }} />
              <div>
                <Typography sx={{ fontWeight: 600 }}>
                  {item.title} × {item.quantity}
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  {[item.dimensions, item.finish].filter(Boolean).join(', ')}
                </Typography>
              </div>
            </Stack>
          ))}
        </Stack>
      </Section>

      <Section title="Deliver to">
        <Typography sx={{ fontWeight: 600 }}>{order.customerName}</Typography>
        <Typography sx={{ overflowWrap: 'anywhere' }}>{order.address}</Typography>
        <Typography>{order.phone}</Typography>
        <Typography sx={{ overflowWrap: 'anywhere' }}>{order.email}</Typography>
      </Section>

      <Section title="Payment details">
        <Stack spacing={0.75}>
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography sx={{ color: 'text.secondary' }}>Status</Typography>
            <StatusBadge status={order.paymentStatus} />
          </Stack>
          <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
            <Typography sx={{ color: 'text.secondary' }}>Order amount</Typography>
            <Typography sx={{ fontWeight: 700 }}>{formatRupees(order.amount)}</Typography>
          </Stack>
          {order.refunds.length > 0 && (
            <>
              <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                <Typography sx={{ color: 'text.secondary' }}>Refunded</Typography>
                <Typography>
                  {formatRupees(toRupees(order.refunds.reduce((sum, r) => sum + toPaise(r.amount), 0)))}
                </Typography>
              </Stack>
              <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                <Typography sx={{ color: 'text.secondary' }}>Net received</Typography>
                <Typography sx={{ fontWeight: 700 }}>{formatRupees(netRevenue(order))}</Typography>
              </Stack>
            </>
          )}
          {order.paidAt && (
            <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 2 }}>
              <Typography sx={{ color: 'text.secondary' }}>Paid on</Typography>
              <Typography sx={{ textAlign: 'right' }}>{formatDate(order.paidAt)}</Typography>
            </Stack>
          )}
          {order.razorpayPaymentId && (
            <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 2 }}>
              <Typography sx={{ color: 'text.secondary' }}>Razorpay Payment ID</Typography>
              <Typography sx={{ fontFamily: 'monospace', fontSize: '0.85rem', overflowWrap: 'anywhere' }}>
                {order.razorpayPaymentId}
              </Typography>
            </Stack>
          )}
          {order.razorpayOrderId && (
            <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 2 }}>
              <Typography sx={{ color: 'text.secondary' }}>Razorpay Order ID</Typography>
              <Typography sx={{ fontFamily: 'monospace', fontSize: '0.85rem', overflowWrap: 'anywhere' }}>
                {order.razorpayOrderId}
              </Typography>
            </Stack>
          )}
          {rzpInfo && (
            <>
              <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 2 }}>
                <Typography sx={{ color: 'text.secondary' }}>Method</Typography>
                <Typography sx={{ fontWeight: 600, textTransform: 'uppercase' }}>
                  {rzpInfo.method}
                  {rzpInfo.detail ? ` (${rzpInfo.detail})` : ''}
                </Typography>
              </Stack>
              <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                <Typography sx={{ color: 'text.secondary' }}>Razorpay fee (incl. tax)</Typography>
                <Typography>{formatRupees(rzpInfo.fee)}</Typography>
              </Stack>
              <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                <Typography sx={{ color: 'text.secondary' }}>Estimated settlement</Typography>
                <Typography sx={{ fontWeight: 700 }}>{formatRupees(rzpInfo.netSettlement)}</Typography>
              </Stack>
            </>
          )}
          {rzpError && <Alert severity="warning">{rzpError}</Alert>}
          <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', pt: 0.5 }}>
            {isAdmin && order.razorpayPaymentId && (
              <Button size="small" variant="outlined" onClick={loadRazorpayDetails} loading={rzpLoading}>
                {rzpInfo ? 'Refresh Razorpay details' : 'Fetch method & fee'}
              </Button>
            )}
            <Button
              size="small"
              variant="outlined"
              component={NextLink}
              href={`/dashboard/orders/packing-slip?ids=${order.id}`}
            >
              Packing slip
            </Button>
            {!wasPaid && whatsappNumber.length >= 10 && (
              <Button
                size="small"
                variant="outlined"
                color="success"
                component="a"
                href={`https://wa.me/${whatsappNumber}?text=${whatsappMessage}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                WhatsApp reminder
              </Button>
            )}
          </Stack>
        </Stack>
      </Section>

      {order.cancelReason && <Alert severity="info">Reason it was closed: {order.cancelReason}</Alert>}

      {order.refunds.length > 0 && (
        <Section title="Refunds">
          <Stack spacing={1.5}>
            {order.refunds.map((refund) => {
              const isFailed = refund.status === REFUND_STATUS.FAILED;
              return (
                <Stack
                  key={refund.id}
                  direction="row"
                  spacing={1}
                  useFlexGap
                  sx={{ flexWrap: 'wrap', alignItems: 'center' }}
                >
                  <Typography sx={{ fontWeight: 700 }}>{formatRupees(refund.amount)}</Typography>
                  <StatusBadge status={refund.status} />
                  <Typography variant="body2">{refund.failureReason ?? refund.reason}</Typography>
                  {isAdmin && isFailed && (
                    <Button
                      size="small"
                      variant="outlined"
                      disabled={action.isPending}
                      onClick={() => handleRefund(refund.id, 'retry')}
                    >
                      Try again
                    </Button>
                  )}
                  {isAdmin && (isFailed || refund.status === REFUND_STATUS.MANUAL) && (
                    <Button
                      size="small"
                      variant="outlined"
                      disabled={action.isPending}
                      onClick={() => setAsking({ refundId: refund.id })}
                    >
                      I have paid it back myself
                    </Button>
                  )}
                </Stack>
              );
            })}
          </Stack>
        </Section>
      )}

      {canUpdate && (
        <Section title="Update the order">
          <Stack component="form" spacing={1.5} onSubmit={handleSave}>
            <TextField select label="Status" value={orderStatus} onChange={(e) => setOrderStatus(e.target.value)}>
              {FULFILMENT_STATUSES.map((status) => (
                <MenuItem key={status} value={status}>
                  {status}
                </MenuItem>
              ))}
            </TextField>
            {needsCourier && (
              <>
                {/* Any other courier can be typed in. */}
                <Autocomplete
                  freeSolo
                  options={courierNames}
                  inputValue={courierPartner}
                  onInputChange={(_, value) => setCourierPartner(value)}
                  renderInput={(params) => <TextField {...params} required label="Courier" />}
                />
                <TextField
                  required
                  label="Tracking ID"
                  value={trackingId}
                  onChange={(e) => setTrackingId(e.target.value)}
                />
              </>
            )}
            <Button type="submit" variant="contained" loading={action.isPending} sx={{ alignSelf: 'flex-start' }}>
              Save
            </Button>
          </Stack>
        </Section>
      )}

      <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
        {isAdmin && !IS_ADMIN_ONLY && (
          <Button component={NextLink} href={`/orders/${order.id}`} variant="outlined">
            View order page
          </Button>
        )}
        {order.invoice && (
          <Button component={NextLink} href={`/orders/${order.id}/invoice`} variant="outlined">
            Invoice {order.invoice.number}
          </Button>
        )}
        {canMarkPaid && (
          <Button variant="outlined" disabled={action.isPending} onClick={() => setAsking('paid')}>
            Mark as paid
          </Button>
        )}
        {isAdmin && CANCELLABLE_STATUSES.includes(order.orderStatus) && (
          <Button variant="outlined" color="error" disabled={action.isPending} onClick={() => setAsking('cancel')}>
            {wasPaid ? 'Cancel and refund' : 'Cancel order'}
          </Button>
        )}
      </Stack>

      <ConfirmDialog
        isOpen={asking === 'paid'}
        title="Mark this order as paid?"
        text="Only do this if you have received the money outside Razorpay."
        action="Mark as paid"
        isBusy={action.isPending}
        onConfirm={() => send({ url, body: { markPaid: true } }, 'Order marked as paid')}
        onClose={() => setAsking(null)}
      />
      <ConfirmDialog
        isOpen={asking === 'cancel'}
        title={wasPaid ? `Cancel this order and refund ${formatRupees(order.amount)}?` : 'Cancel this order?'}
        text={
          <TextField
            label="Reason"
            helperText="The customer will see this."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            sx={{ mt: 1 }}
          />
        }
        action={wasPaid ? 'Cancel and refund' : 'Cancel order'}
        isBusy={action.isPending}
        onConfirm={() => send({ url: `${url}/cancel`, method: 'POST', body: { reason } }, 'Order cancelled')}
        onClose={() => setAsking(null)}
      />
      <ConfirmDialog
        isOpen={asking !== null && typeof asking === 'object'}
        title="Mark this refund as done?"
        text="Only do this after you have sent the money back yourself."
        action="Mark as done"
        isBusy={action.isPending}
        onConfirm={() => asking !== null && typeof asking === 'object' && handleRefund(asking.refundId, 'mark-done')}
        onClose={() => setAsking(null)}
      />
    </Stack>
  );
}
