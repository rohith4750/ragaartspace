import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import MuiLink from '@mui/material/Link';
import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import NextLink from '@/components/ui/NextLink';
import { formatDate } from '@/lib/dates';
import { splitGst } from '@/lib/invoice';
import { formatRupees, toPaise, toRupees } from '@/lib/money';
import { orderNumber } from '@/lib/order-status';
import { loadOrder } from '../load-order';
import { MANAGERS } from '@/lib/roles';
import { IS_ADMIN_ONLY } from '@/lib/site';
import PrintButton from './PrintButton';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Invoice | Raaga Artspace',
  referrer: 'no-referrer',
  robots: { index: false },
};

interface Props {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ token?: string | string[] }>;
}

const paise = (amount: number) => formatRupees(toRupees(amount));

export default async function InvoicePage({ params, searchParams }: Props) {
  const [{ id }, { token }] = await Promise.all([params, searchParams]);
  const order = await loadOrder(id, token, MANAGERS);
  const { invoice } = order;
  if (!invoice) notFound();

  const { gstRate } = invoice;
  const lines = order.items.map((item) => {
    const total = toPaise(item.unitPrice) * item.quantity;
    return { item, total, ...splitGst(total, gstRate ?? 0) };
  });
  const sum = (key: 'total' | 'taxable' | 'halfTax' | 'tax') =>
    lines.reduce((total, line) => total + line[key], 0);
  // Within one state the tax is shared between the centre and the state.
  const isSameState = order.state === invoice.sellerState;

  return (
    <div className="mx-auto w-full max-w-4xl px-4 pb-8 pt-5 md:px-8 lg:pt-9 print:max-w-none print:p-0">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4 print:hidden">
        <MuiLink
          component={NextLink}
          href={
            IS_ADMIN_ONLY
              ? `/dashboard/orders?order=${order.id}`
              : `/orders/${order.id}${typeof token === 'string' ? `?token=${token}` : ''}`
          }
          sx={{ py: 1, fontWeight: 600 }}
        >
          Back to order
        </MuiLink>
        <PrintButton />
      </div>

      <Paper
        component="article"
        variant="outlined"
        className="space-y-6 rounded-3xl p-4 text-[0.9375rem] md:p-8 print:border-0 print:p-0"
      >
        <header className="flex flex-col sm:flex-row sm:justify-between gap-6 border-b border-edge pb-6">
          <div className="space-y-1">
            <Typography variant="h4" component="h1">
              {gstRate === null ? 'Invoice' : 'Tax Invoice'}
            </Typography>
            <p>Invoice no: <strong>{invoice.number}</strong></p>
            <p>Invoice date: {formatDate(invoice.issuedAt)}</p>
            <p>Order: #{orderNumber(order.id)}, {formatDate(order.createdAt)}</p>
          </div>
          <div className="sm:text-right space-y-1">
            <p className="font-semibold">{invoice.sellerName}</p>
            {invoice.sellerAddress && <p className="max-w-xs whitespace-pre-line">{invoice.sellerAddress}</p>}
            {invoice.gstin && <p>GSTIN: {invoice.gstin}</p>}
          </div>
        </header>

        <section className="space-y-1">
          <Typography component="h2" sx={{ fontWeight: 600 }}>
            Billed and shipped to
          </Typography>
          <p>{order.customerName}</p>
          <p className="max-w-md break-words">{order.address}</p>
          <p>{order.phone}</p>
          {gstRate !== null && <p>Place of supply: {order.state ?? order.address}</p>}
        </section>

        <TableContainer>
          <Table size="small" sx={{ '& td, & th': { pl: 0, py: 1.25, verticalAlign: 'top' }, '& tr > :last-child': { pr: 0 } }}>
            <TableHead>
              <TableRow>
                <TableCell>Item</TableCell>
                {gstRate !== null && <TableCell>HSN</TableCell>}
                <TableCell align="right">Qty</TableCell>
                <TableCell align="right">Price</TableCell>
                {gstRate !== null && <TableCell align="right">Taxable value</TableCell>}
                {gstRate !== null && <TableCell align="right">GST ({gstRate}%)</TableCell>}
                <TableCell align="right">Total</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {lines.map(({ item, total, taxable, tax }) => (
                <TableRow key={item.id}>
                  <TableCell>
                    {item.title}
                    <span className="block text-sm text-ink/75">
                      {[item.dimensions, item.finish].filter(Boolean).join(', ')}
                    </span>
                  </TableCell>
                  {gstRate !== null && <TableCell>{invoice.hsnCode}</TableCell>}
                  <TableCell align="right">{item.quantity}</TableCell>
                  <TableCell align="right">{formatRupees(item.unitPrice)}</TableCell>
                  {gstRate !== null && <TableCell align="right">{paise(taxable)}</TableCell>}
                  {gstRate !== null && <TableCell align="right">{paise(tax)}</TableCell>}
                  <TableCell align="right">{paise(total)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>

        <dl className="ml-auto w-full max-w-xs grid grid-cols-2 gap-y-2 [&_dd]:text-right">
          {gstRate !== null && (
            <>
              <dt>Taxable value</dt>
              <dd>{paise(sum('taxable'))}</dd>
              {isSameState ? (
                <>
                  <dt>CGST ({gstRate / 2}%)</dt>
                  <dd>{paise(sum('halfTax'))}</dd>
                  <dt>SGST/UTGST ({gstRate / 2}%)</dt>
                  <dd>{paise(sum('halfTax'))}</dd>
                </>
              ) : (
                <>
                  <dt>IGST ({gstRate}%)</dt>
                  <dd>{paise(sum('tax'))}</dd>
                </>
              )}
            </>
          )}
          <dt className="font-semibold text-base border-t border-edge pt-2">Total</dt>
          <dd className="font-semibold text-base border-t border-edge pt-2">{paise(sum('total'))}</dd>
        </dl>

        <footer className="text-sm text-ink/75 border-t border-edge pt-4 space-y-1">
          {gstRate !== null && <p>Tax is not payable on reverse charge.</p>}
          {order.razorpayPaymentId && <p>Paid online with Razorpay. Payment ID: {order.razorpayPaymentId}</p>}
          <p>This is a computer-generated invoice and does not need a signature.</p>
        </footer>
      </Paper>
    </div>
  );
}
