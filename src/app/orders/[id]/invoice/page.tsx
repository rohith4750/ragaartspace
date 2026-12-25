import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { formatDate } from '@/lib/dates';
import { splitGst } from '@/lib/invoice';
import { formatRupees, toPaise, toRupees } from '@/lib/money';
import { orderNumber } from '@/lib/order-status';
import { loadOrder } from '../load-order';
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
  const order = await loadOrder(id, token);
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
    <div className="max-w-4xl mx-auto px-4 md:px-8 py-12 w-full print:p-0 print:max-w-none">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6 print:hidden">
        <Link
          href={`/orders/${order.id}${typeof token === 'string' ? `?token=${token}` : ''}`}
          className="text-sm text-brand-dark/60 hover:text-brand-dark"
        >
          Back to order
        </Link>
        <PrintButton />
      </div>

      <article className="bg-white text-brand-dark rounded-2xl border border-[#EAE3DB] p-6 md:p-10 space-y-8 text-sm print:border-0 print:p-0">
        <header className="flex flex-col sm:flex-row sm:justify-between gap-6 border-b border-[#EAE3DB] pb-6">
          <div className="space-y-1">
            <h1 className="font-serif text-2xl">{gstRate === null ? 'Invoice' : 'Tax Invoice'}</h1>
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
          <h2 className="font-semibold">Billed and shipped to</h2>
          <p>{order.customerName}</p>
          <p className="max-w-md break-words">{order.address}</p>
          <p>{order.phone}</p>
          {gstRate !== null && <p>Place of supply: {order.state ?? order.address}</p>}
        </section>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#EAE3DB] text-xs">
                <th className="py-2 pr-3">Item</th>
                {gstRate !== null && <th className="py-2 pr-3">HSN</th>}
                <th className="py-2 pr-3 text-right">Qty</th>
                <th className="py-2 pr-3 text-right">Price</th>
                {gstRate !== null && <th className="py-2 pr-3 text-right">Taxable value</th>}
                {gstRate !== null && <th className="py-2 pr-3 text-right">GST ({gstRate}%)</th>}
                <th className="py-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {lines.map(({ item, total, taxable, tax }) => (
                <tr key={item.id} className="border-b border-[#F8F4EF] align-top">
                  <td className="py-3 pr-3">
                    {item.title}
                    <span className="block text-xs text-brand-dark/70">
                      {[item.dimensions, item.finish].filter(Boolean).join(', ')}
                    </span>
                  </td>
                  {gstRate !== null && <td className="py-3 pr-3">{invoice.hsnCode}</td>}
                  <td className="py-3 pr-3 text-right">{item.quantity}</td>
                  <td className="py-3 pr-3 text-right">{formatRupees(item.unitPrice)}</td>
                  {gstRate !== null && <td className="py-3 pr-3 text-right">{paise(taxable)}</td>}
                  {gstRate !== null && <td className="py-3 pr-3 text-right">{paise(tax)}</td>}
                  <td className="py-3 text-right">{paise(total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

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
          <dt className="font-semibold text-base border-t border-[#EAE3DB] pt-2">Total</dt>
          <dd className="font-semibold text-base border-t border-[#EAE3DB] pt-2">{paise(sum('total'))}</dd>
        </dl>

        <footer className="text-xs text-brand-dark/70 border-t border-[#EAE3DB] pt-4 space-y-1">
          {gstRate !== null && <p>Tax is not payable on reverse charge.</p>}
          {order.razorpayPaymentId && <p>Paid online with Razorpay. Payment ID: {order.razorpayPaymentId}</p>}
          <p>This is a computer-generated invoice and does not need a signature.</p>
        </footer>
      </article>
    </div>
  );
}
