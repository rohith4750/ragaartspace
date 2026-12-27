'use client';

import React, { Suspense, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import ArrowBack from '@mui/icons-material/ArrowBack';
import ContentCut from '@mui/icons-material/ContentCut';
import LocalShipping from '@mui/icons-material/LocalShipping';
import PictureAsPdf from '@mui/icons-material/PictureAsPdf';
import ReceiptLong from '@mui/icons-material/ReceiptLong';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Grid from '@mui/material/Grid';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import NextLink from '@/components/ui/NextLink';
import { useAdminOrders } from '@/hooks/useAdminOrders';
import { formatDate } from '@/lib/dates';
import { formatRupees } from '@/lib/money';
import { isPaid, orderNumber } from '@/lib/order-status';
import type { Order } from '@/types';

interface ShopInfo {
  legalName?: string | null;
  address?: string | null;
  state?: string | null;
  whatsapp?: string | null;
  gstin?: string | null;
}

type Mode = 'bill' | 'label';
type PaperSize = 'A4' | 'Legal';

const LABELS_PER_PAGE: Record<PaperSize, number> = {
  A4: 10, // 2 columns × 5 rows (54mm each = 270mm within 285mm usable height)
  Legal: 12, // 2 columns × 6 rows (54mm each = 324mm within 343mm usable height)
};

export default function PackingSlipPage() {
  return (
    <Suspense fallback={<Skeleton variant="rounded" height={400} />}>
      <PackingSlips />
    </Suspense>
  );
}

function PackingSlips() {
  const params = useSearchParams();
  const [mode, setMode] = useState<Mode>(params.get('mode') === 'label' ? 'label' : 'bill');
  const [paper, setPaper] = useState<PaperSize>('A4');

  const { data: orders = [], isLoading, error } = useAdminOrders();
  const { data: shop } = useQuery<ShopInfo>({
    queryKey: ['admin-settings'],
    queryFn: async () => {
      const res = await fetch('/api/settings');
      if (!res.ok) return {};
      return res.json();
    },
  });

  const idsParam = (params.get('ids') ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);

  // Orders shown in the picker: URL ids if provided, otherwise all Pending + Processing orders.
  const pool =
    idsParam.length > 0
      ? orders.filter((order) => idsParam.includes(order.id))
      : orders.filter((order) => order.orderStatus === 'Pending' || order.orderStatus === 'Processing');

  // Track only deselected IDs so newly loaded orders default to selected with zero useEffect.
  const [excluded, setExcluded] = useState<string[]>([]);
  const selected = pool.filter((order) => !excluded.includes(order.id));
  const toggleOrder = (id: string) =>
    setExcluded((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    );

  if (isLoading) return <Skeleton variant="rounded" height={400} />;
  if (error) return <Alert severity="error">Could not load orders for printing.</Alert>;

  const shopName = shop?.legalName || 'Raaga Artspace';
  const perPage = LABELS_PER_PAGE[paper];
  const labelPages: Order[][] = [];
  for (let i = 0; i < selected.length; i += perPage) {
    labelPages.push(selected.slice(i, i + perPage));
  }

  return (
    <Box sx={{ width: '100%', '@media print': { maxWidth: 'none' } }}>
      <style>{`
        @page { size: ${paper}; margin: 6mm; }
        @media print {
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; background: #fff !important; }
        }
      `}</style>

      {/* Controls — hidden when printing */}
      <Stack spacing={1.5} sx={{ mb: 2, '@media print': { display: 'none' } }}>
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={1.5}
          sx={{ alignItems: { xs: 'stretch', md: 'center' }, flexWrap: 'wrap' }}
        >
          <Button
            component={NextLink}
            href="/dashboard/orders"
            startIcon={<ArrowBack />}
            color="inherit"
            sx={{ alignSelf: 'flex-start' }}
          >
            Back to orders
          </Button>

          <ToggleButtonGroup
            exclusive
            size="small"
            value={mode}
            onChange={(_, value: Mode | null) => value && setMode(value)}
            aria-label="Print template"
          >
            <ToggleButton value="bill" sx={{ px: 2, gap: 0.75, whiteSpace: 'nowrap' }}>
              <ReceiptLong fontSize="small" />
              Bill & Packing Slip
            </ToggleButton>
            <ToggleButton value="label" sx={{ px: 2, gap: 0.75, whiteSpace: 'nowrap' }}>
              <LocalShipping fontSize="small" />
              Box Address Label
            </ToggleButton>
          </ToggleButtonGroup>

          <ToggleButtonGroup
            exclusive
            size="small"
            value={paper}
            onChange={(_, value: PaperSize | null) => value && setPaper(value)}
            aria-label="Paper size"
          >
            <ToggleButton value="A4" sx={{ px: 1.75, whiteSpace: 'nowrap' }}>
              A4 ({LABELS_PER_PAGE.A4}/sheet)
            </ToggleButton>
            <ToggleButton value="Legal" sx={{ px: 1.75, whiteSpace: 'nowrap' }}>
              Legal ({LABELS_PER_PAGE.Legal}/sheet)
            </ToggleButton>
          </ToggleButtonGroup>

          <Box sx={{ flexGrow: 1 }} />

          <Button
            variant="contained"
            startIcon={<PictureAsPdf />}
            disabled={selected.length === 0}
            onClick={() => window.print()}
          >
            Print / Save {selected.length}{' '}
            {mode === 'label'
              ? selected.length === 1
                ? 'Label'
                : 'Labels'
              : selected.length === 1
                ? 'PDF'
                : 'PDFs'}
          </Button>
        </Stack>

        {/* Order selection bar */}
        {pool.length > 1 && (
          <Stack
            direction="row"
            spacing={1}
            useFlexGap
            sx={{
              flexWrap: 'wrap',
              alignItems: 'center',
              p: 1.25,
              bgcolor: '#fff',
              border: '1px solid #ebdcc6',
              borderRadius: '8px',
            }}
          >
            <Typography variant="body2" sx={{ fontWeight: 700, mr: 0.5 }}>
              Selected ({selected.length}/{pool.length}):
            </Typography>
            {pool.map((order) => {
              const isSelected = !excluded.includes(order.id);
              return (
                <Chip
                  key={order.id}
                  size="small"
                  label={`#${orderNumber(order.id)} · ${order.customerName}`}
                  color={isSelected ? 'primary' : 'default'}
                  variant={isSelected ? 'filled' : 'outlined'}
                  onClick={() => toggleOrder(order.id)}
                />
              );
            })}
            <Box sx={{ flexGrow: 1 }} />
            <Button size="small" onClick={() => setExcluded([])}>
              All
            </Button>
            <Button size="small" color="inherit" onClick={() => setExcluded(pool.map((o) => o.id))}>
              None
            </Button>
          </Stack>
        )}

        {mode === 'label' && (
          <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', color: 'text.secondary' }}>
            <ContentCut sx={{ fontSize: 16 }} />
            <Typography variant="caption">
              Cut along the dotted black lines · <strong>{paper}</strong> fits up to{' '}
              <strong>{perPage} labels per sheet</strong> (2 × {perPage / 2}).
            </Typography>
          </Stack>
        )}
      </Stack>

      {selected.length === 0 ? (
        <Alert severity="info">Select at least one order above to print.</Alert>
      ) : mode === 'label' ? (
        <Stack spacing={3} sx={{ '@media print': { gap: 0 } }}>
          {labelPages.map((pageOrders, pageIndex) => (
            <Box
              key={pageIndex}
              sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: 0,
                bgcolor: '#fff',
                borderTop: '1px dashed #000',
                borderLeft: '1px dashed #000',
                pageBreakAfter: 'always',
                '&:last-of-type': { pageBreakAfter: 'auto' },
              }}
            >
              {pageOrders.map((order) => (
                <AddressLabel key={order.id} order={order} shop={shop} shopName={shopName} />
              ))}
            </Box>
          ))}
        </Stack>
      ) : (
        <Stack spacing={3} sx={{ '@media print': { gap: 0 } }}>
          {selected.map((order) => (
            <OrderBill key={order.id} order={order} shop={shop} shopName={shopName} />
          ))}
        </Stack>
      )}
    </Box>
  );
}

/** Compact B&W box address label sized to fit 10/sheet on A4 and 12/sheet on Legal (2 cols × 54mm rows). */
function AddressLabel({
  order,
  shop,
  shopName,
}: {
  order: Order;
  shop?: ShopInfo;
  shopName: string;
}) {
  const paid = isPaid(order.paymentStatus);
  const totalPieces = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const pinMatch = order.address.match(/\b(\d{6})\b/);

  return (
    <Box
      sx={{
        height: '54mm',
        boxSizing: 'border-box',
        borderRight: '1px dashed #000',
        borderBottom: '1px dashed #000',
        p: '3mm',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        bgcolor: '#fff',
        color: '#000',
        overflow: 'hidden',
        breakInside: 'avoid',
      }}
    >
      {/* Inner crisp solid box inside the dotted cut margin */}
      <Box
        sx={{
          flex: 1,
          border: '1.5px solid #000',
          borderRadius: '4px',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Header strip */}
        <Stack
          direction="row"
          sx={{
            px: 1,
            py: 0.4,
            borderBottom: '1.5px solid #000',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 1,
          }}
        >
          <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', minWidth: 0 }}>
            <Avatar
              src="/images/logo.jpg"
              alt=""
              sx={{
                width: 18,
                height: 18,
                border: '1px solid #000',
                filter: 'grayscale(100%) contrast(1.25)',
              }}
            />
            <Typography noWrap sx={{ fontWeight: 800, fontSize: '0.72rem', letterSpacing: 0.8 }}>
              {shopName.toUpperCase()}
            </Typography>
          </Stack>
          <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', flexShrink: 0 }}>
            <Typography sx={{ fontWeight: 700, fontSize: '0.68rem' }}>
              #{orderNumber(order.id)}
            </Typography>
            <Box
              sx={{
                px: 0.6,
                py: 0.1,
                border: '1px solid #000',
                borderRadius: '2px',
                bgcolor: paid ? '#000' : '#fff',
                color: paid ? '#fff' : '#000',
                fontSize: '0.6rem',
                fontWeight: 800,
                lineHeight: 1.3,
              }}
            >
              {paid ? 'PREPAID' : 'UNPAID'}
            </Box>
          </Stack>
        </Stack>

        {/* Recipient address */}
        <Box sx={{ flex: 1, px: 1.1, py: 0.6, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <Typography sx={{ fontSize: '0.58rem', fontWeight: 800, letterSpacing: 0.8, lineHeight: 1 }}>
            TO:
          </Typography>
          <Typography noWrap sx={{ fontSize: '0.88rem', fontWeight: 800, lineHeight: 1.2, mt: 0.2 }}>
            {order.customerName}
          </Typography>
          <Typography
            sx={{
              fontSize: '0.7rem',
              lineHeight: 1.25,
              mt: 0.2,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {order.address}
          </Typography>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mt: 0.45 }}>
            {pinMatch && (
              <Box
                sx={{
                  px: 0.6,
                  py: 0.05,
                  border: '1.5px solid #000',
                  borderRadius: '2px',
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  letterSpacing: 1,
                }}
              >
                PIN: {pinMatch[1]}
              </Box>
            )}
            <Typography sx={{ fontSize: '0.74rem', fontWeight: 800 }}>
              Ph: {order.phone}
            </Typography>
          </Stack>
        </Box>

        {/* Return address + box tag */}
        <Stack
          direction="row"
          spacing={1}
          sx={{
            px: 1,
            py: 0.35,
            borderTop: '1px dotted #000',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Typography noWrap sx={{ fontSize: '0.6rem', minWidth: 0 }}>
            <strong>FROM:</strong> {shopName}
            {shop?.state ? `, ${shop.state}` : ''}
            {shop?.whatsapp ? ` · ${shop.whatsapp}` : ''}
          </Typography>
          <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', flexShrink: 0 }}>
            <Typography sx={{ fontSize: '0.6rem', fontWeight: 700 }}>Qty: {totalPieces}</Typography>
            <Box
              sx={{
                px: 0.5,
                border: '1px solid #000',
                borderRadius: '2px',
                fontSize: '0.55rem',
                fontWeight: 800,
                letterSpacing: 0.5,
                lineHeight: 1.4,
              }}
            >
              FRAGILE
            </Box>
          </Stack>
        </Stack>
      </Box>
    </Box>
  );
}

/** Full A4 / Legal B&W Order Bill & Packing Slip. */
function OrderBill({
  order,
  shop,
  shopName,
}: {
  order: Order;
  shop?: ShopInfo;
  shopName: string;
}) {
  const paid = isPaid(order.paymentStatus);
  const totalPieces = order.items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <Box
      sx={{
        bgcolor: '#fff',
        color: '#000',
        border: '1.5px solid #000',
        borderRadius: '8px',
        overflow: 'hidden',
        breakInside: 'avoid',
        pageBreakAfter: 'always',
        '&:last-of-type': { pageBreakAfter: 'auto' },
        '@media print': { borderRadius: 0, border: '1.5px solid #000' },
      }}
    >
      {/* Crisp B&W Header */}
      <Box
        sx={{
          bgcolor: '#fff',
          color: '#000',
          borderBottom: '2px solid #000',
          px: 3.5,
          py: 2.5,
        }}
      >
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 2 }}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
            <Avatar
              src="/images/logo.jpg"
              alt=""
              sx={{ width: 42, height: 42, border: '1.5px solid #000', filter: 'grayscale(100%) contrast(1.25)' }}
            />
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 800, letterSpacing: 2, lineHeight: 1.1, color: '#000' }}>
                {shopName.toUpperCase()}
              </Typography>
              <Typography variant="body2" sx={{ color: '#000', fontWeight: 600, letterSpacing: 0.5 }}>
                Order Bill & Packing Slip
              </Typography>
            </Box>
          </Stack>
          <Box sx={{ textAlign: 'right', color: '#000' }}>
            <Typography variant="h6" sx={{ fontWeight: 800 }}>
              #{orderNumber(order.id)}
            </Typography>
            <Typography variant="body2">{formatDate(order.paidAt ?? order.createdAt)}</Typography>
          </Box>
        </Stack>
      </Box>

      {/* Addresses */}
      <Box sx={{ p: 3.5 }}>
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Typography variant="overline" sx={{ color: 'text.secondary', fontWeight: 700 }}>
              Bill & Ship To
            </Typography>
            <Typography sx={{ fontWeight: 700, mt: 0.25 }}>{order.customerName}</Typography>
            <Typography variant="body2" sx={{ whiteSpace: 'pre-line', mt: 0.25 }}>
              {order.address}
            </Typography>
            <Typography variant="body2" sx={{ mt: 0.5 }}>
              Phone: <strong>{order.phone}</strong>
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {order.email}
            </Typography>
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }} sx={{ textAlign: { sm: 'right' } }}>
            <Typography variant="overline" sx={{ color: 'text.secondary', fontWeight: 700 }}>
              From
            </Typography>
            <Typography sx={{ fontWeight: 700, mt: 0.25 }}>{shopName}</Typography>
            {shop?.address && (
              <Typography variant="body2" sx={{ whiteSpace: 'pre-line', mt: 0.25 }}>
                {shop.address}
              </Typography>
            )}
            {shop?.state && <Typography variant="body2">{shop.state}</Typography>}
            {shop?.whatsapp && <Typography variant="body2">WhatsApp: {shop.whatsapp}</Typography>}
            {shop?.gstin && <Typography variant="body2">GSTIN: {shop.gstin}</Typography>}
            <Box sx={{ mt: 1, display: 'flex', justifyContent: { sm: 'flex-end' } }}>
              <Box
                sx={{
                  px: 1.25,
                  py: 0.25,
                  border: '1.5px solid #000',
                  borderRadius: '4px',
                  bgcolor: paid ? '#000' : '#fff',
                  color: paid ? '#fff' : '#000',
                  fontSize: '0.75rem',
                  fontWeight: 800,
                }}
              >
                Payment: {order.paymentStatus}
              </Box>
            </Box>
          </Grid>
        </Grid>

        {/* Items Table */}
        <TableContainer sx={{ border: '1.5px solid #000', borderRadius: '6px' }}>
          <Table size="small">
            <TableHead sx={{ bgcolor: '#fff', '& th': { borderBottom: '1.5px solid #000', color: '#000', fontWeight: 800 } }}>
              <TableRow>
                <TableCell align="center" sx={{ width: 44 }}>
                  #
                </TableCell>
                <TableCell>Item</TableCell>
                <TableCell align="center" sx={{ width: 70 }}>
                  Qty
                </TableCell>
                <TableCell align="right" sx={{ width: 110 }}>
                  Price
                </TableCell>
                <TableCell align="right" sx={{ width: 115 }}>
                  Total
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {order.items.map((item, index) => (
                <TableRow key={item.id}>
                  <TableCell align="center" sx={{ fontWeight: 600 }}>
                    {index + 1}
                  </TableCell>
                  <TableCell>
                    <Typography sx={{ fontWeight: 600 }}>{item.title}</Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                      {[item.dimensions, item.finish].filter(Boolean).join(' · ')}
                    </Typography>
                  </TableCell>
                  <TableCell align="center">{item.quantity}</TableCell>
                  <TableCell align="right">{formatRupees(item.unitPrice)}</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 600 }}>
                    {formatRupees(item.unitPrice * item.quantity)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Totals */}
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          sx={{ justifyContent: 'space-between', alignItems: { sm: 'flex-end' }, mt: 2.5 }}
        >
          <Box sx={{ fontSize: '0.8125rem', color: 'text.secondary' }}>
            <Typography variant="body2">
              Pieces: <strong>{totalPieces}</strong> · Order status: <strong>{order.orderStatus}</strong>
            </Typography>
            {order.razorpayPaymentId && (
              <Typography variant="body2" sx={{ fontFamily: 'monospace', mt: 0.25 }}>
                Razorpay Payment ID: {order.razorpayPaymentId}
              </Typography>
            )}
            {order.razorpayOrderId && (
              <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                Razorpay Order ID: {order.razorpayOrderId}
              </Typography>
            )}
          </Box>
          <Box sx={{ minWidth: 240, border: '1.5px solid #000', borderRadius: '6px', p: 1.5, bgcolor: '#fff', color: '#000' }}>
            <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.5 }}>
              <Typography variant="body2">Subtotal</Typography>
              <Typography variant="body2">{formatRupees(order.amount)}</Typography>
            </Stack>
            <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.75 }}>
              <Typography variant="body2">Delivery</Typography>
              <Typography variant="body2" sx={{ fontWeight: 700 }}>
                Free
              </Typography>
            </Stack>
            <Divider sx={{ my: 0.75, borderColor: '#000' }} />
            <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
              <Typography sx={{ fontWeight: 800 }}>{paid ? 'Total Paid' : 'Total Due'}</Typography>
              <Typography sx={{ fontWeight: 800, color: '#000' }}>
                {formatRupees(order.amount)}
              </Typography>
            </Stack>
          </Box>
        </Stack>

        {/* Footer */}
        <Divider sx={{ my: 2.5 }} />
        <Typography variant="body2" sx={{ textAlign: 'center', color: 'text.secondary' }}>
          Thank you for supporting handmade art! · {shopName} · Computer-generated bill / packing slip.
        </Typography>
      </Box>
    </Box>
  );
}
