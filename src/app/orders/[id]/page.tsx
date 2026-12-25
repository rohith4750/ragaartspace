import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Clock, CheckCircle, FileText, Mail, MapPin, Package, Phone, Truck } from 'lucide-react';
import StatusBadge from '@/components/orders/StatusBadge';
import { courierTrackingUrl } from '@/lib/couriers';
import { formatDate, formatTime } from '@/lib/dates';
import { formatRupees } from '@/lib/money';
import {
  CANCELLABLE_STATUSES,
  DISPATCHED_STATUSES,
  FULFILMENT_STATUSES,
  isPaid,
  ORDER_STATUS,
  orderNumber,
  REFUND_STATUS,
} from '@/lib/order-status';
import { paymentDetails } from '@/lib/orders';
import { returnableQuantities, returnDeadline } from '@/lib/returns';
import CancelOrder from './CancelOrder';
import { loadOrder, type FullOrder } from './load-order';
import PayNow from './PayNow';
import ReturnItems from './ReturnItems';

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ token?: string | string[] }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return {
    title: `Order #${orderNumber(id)} | Raaga Artspace`,
    // The link can contain a secret, so don't pass it on to other sites.
    referrer: 'no-referrer',
    robots: { index: false },
  };
}

const STEPS = [
  { label: 'Order Placed', desc: 'We have received your order details.', icon: Clock },
  { label: 'Processing', desc: 'Preparing your canvas package.', icon: Package },
  { label: 'Shipped', desc: 'On its way with the courier.', icon: Truck },
  { label: 'Delivered', desc: 'Arrived at your sanctuary.', icon: CheckCircle },
];

/** Explains where the order stands when it is not simply on its way. */
function statusNote(order: FullOrder) {
  switch (order.orderStatus) {
    case ORDER_STATUS.AWAITING_PAYMENT:
      return `We are holding your paintings until ${formatTime(order.paymentDueAt!)}. Please pay before then. If you have already paid, wait a minute and refresh this page. Please do not pay twice.`;
    case ORDER_STATUS.EXPIRED:
      return 'This order was not paid for in time, so the paintings are back on sale. You are welcome to order them again.';
    case ORDER_STATUS.CANCELLED:
      return `This order was cancelled${order.cancelledAt ? ` on ${formatDate(order.cancelledAt)}` : ''}.${order.cancelReason ? ` Reason: ${order.cancelReason}` : ''}`;
    case ORDER_STATUS.RETURNED:
      return 'Everything in this order has been returned.';
    default:
      return null;
  }
}

export default async function OrderPage({ params, searchParams }: Props) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const token = typeof query.token === 'string' ? query.token : null;
  const order = await loadOrder(id, token);

  const note = statusNote(order);
  const currentStep = FULFILMENT_STATUSES.indexOf(order.orderStatus);
  const shipment = DISPATCHED_STATUSES.includes(order.orderStatus) ? order.shipments[0] : undefined;
  const payment = order.orderStatus === ORDER_STATUS.AWAITING_PAYMENT ? paymentDetails(order) : null;

  const deadline = returnDeadline(order);
  const available = returnableQuantities(order);
  const returnable = order.items
    .map((item) => ({ id: item.id, title: item.title, available: available.get(item.id) ?? 0 }))
    .filter((item) => item.available > 0);
  const canReturn = deadline !== null && deadline > new Date() && returnable.length > 0;

  return (
    <div className="max-w-3xl mx-auto px-4 md:px-8 py-12 w-full flex-grow">
      <Link
        href="/"
        className="inline-flex items-center space-x-2 text-sm text-brand-dark/60 hover:text-brand-dark transition-colors mb-8"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Return to Gallery</span>
      </Link>

      <div className="bg-brand-card rounded-3xl p-6 md:p-10 border border-[#EAE3DB] shadow-xs space-y-10">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between border-b border-[#F8F4EF] pb-6 gap-4">
          <div className="space-y-1">
            <h1 className="font-serif text-2xl md:text-3xl text-brand-dark">
              Order #{orderNumber(order.id)}
            </h1>
            <p className="text-xs text-brand-dark/60">Placed on {formatDate(order.createdAt)}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={order.orderStatus} />
            {(isPaid(order.paymentStatus) || currentStep >= 0) && (
              <span className="flex items-center gap-1.5 text-xs text-brand-dark/60">
                Payment: <StatusBadge status={order.paymentStatus} />
              </span>
            )}
          </div>
        </div>

        {note && (
          <div className="bg-brand-light border border-[#EAE3DB] rounded-2xl p-5 text-sm text-brand-dark/80 leading-relaxed space-y-4">
            <p>{note}</p>
            {payment && <PayNow orderId={order.id} token={token} payment={payment} />}
          </div>
        )}

        {currentStep >= 0 && (
          <div className="space-y-6">
            <h2 className="font-serif text-xl text-brand-dark">Delivery Progress</h2>
            <ol className="grid grid-cols-1 md:grid-cols-4 gap-6 pt-4 relative">
              <li aria-hidden className="hidden md:block absolute top-[44px] left-[12.5%] right-[12.5%] h-0.5 bg-[#EAE3DB]">
                <span
                  className="block h-full bg-brand-accent"
                  style={{ width: `${(currentStep / (STEPS.length - 1)) * 100}%` }}
                />
              </li>
              {STEPS.map(({ label, desc, icon: Icon }, index) => {
                const isDone = index <= currentStep;
                return (
                  <li
                    key={label}
                    aria-current={index === currentStep ? 'step' : undefined}
                    className="flex md:flex-col items-center gap-4 md:gap-3 md:text-center relative"
                  >
                    <span
                      className={`w-14 h-14 rounded-full flex items-center justify-center border-2 flex-shrink-0 ${
                        isDone
                          ? 'bg-brand-accent border-brand-accent text-white shadow-xs'
                          : 'bg-white border-[#EAE3DB] text-brand-dark/30'
                      } ${index === currentStep ? 'ring-4 ring-brand-accent/20' : ''}`}
                    >
                      <Icon className="w-6 h-6" />
                    </span>
                    <span className="space-y-0.5">
                      <span className={`block font-serif text-sm font-semibold ${isDone ? 'text-brand-dark' : 'text-brand-dark/60'}`}>
                        {label}
                      </span>
                      <span className="block text-xs text-brand-dark/60 leading-relaxed">{desc}</span>
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        )}

        {shipment && (
          <div className="bg-brand-light border border-[#EAE3DB] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-brand-dark">
            <div className="space-y-1">
              <h2 className="font-serif text-lg flex items-center gap-2">
                <Truck className="w-5 h-5 text-brand-accent" />
                Shipped with {shipment.courierPartner}
              </h2>
              <p className="text-sm text-brand-dark/70">
                Tracking ID: <span className="font-mono font-bold select-all">{shipment.trackingId}</span>
                <span className="block text-xs mt-1">Courier status: {shipment.currentStatus}</span>
              </p>
            </div>
            <a
              href={courierTrackingUrl(shipment.courierPartner, shipment.trackingId)}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-brand-accent hover:bg-brand-accent-hover text-white px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors text-center"
            >
              Track Package
            </a>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-8 border-t border-[#F8F4EF]">
          <div className="space-y-4">
            <h2 className="font-serif text-lg text-brand-dark flex items-center gap-2">
              <FileText className="w-5 h-5 text-brand-accent" />
              Items
            </h2>
            <div className="bg-brand-light border border-[#EAE3DB] p-5 rounded-2xl space-y-4 text-sm">
              {order.items.map((item) => (
                <div key={item.id} className="flex justify-between items-start gap-3 pb-4 border-b border-[#EAE3DB]">
                  <div className="flex items-start space-x-3">
                    <span className="w-12 h-12 rounded-lg bg-white overflow-hidden flex-shrink-0 border border-[#EAE3DB]">
                      <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" />
                    </span>
                    <div>
                      <span className="font-serif font-medium text-brand-dark block">{item.title}</span>
                      <span className="text-xs text-brand-dark/60 block">{item.dimensions}</span>
                      <span className="text-xs text-brand-dark/60 block">
                        {item.finish && `${item.finish}, `}Qty: {item.quantity}
                      </span>
                    </div>
                  </div>
                  <span className="font-serif text-brand-dark whitespace-nowrap">
                    {formatRupees(item.unitPrice * item.quantity)}
                  </span>
                </div>
              ))}

              <div className="flex justify-between font-semibold text-brand-dark text-base">
                <span>{isPaid(order.paymentStatus) ? 'Total paid' : 'Total'}</span>
                <span className="font-serif">{formatRupees(order.amount)}</span>
              </div>
              {order.refunds.map((refund) => (
                <div key={refund.id} className="flex justify-between gap-3 text-brand-dark/70">
                  <span>
                    Refund
                    <span className="block text-xs">
                      {refund.status === REFUND_STATUS.PROCESSED && refund.processedAt
                        ? `Sent on ${formatDate(refund.processedAt)}. Banks can take 5 to 7 working days.`
                        : 'We are processing it.'}
                    </span>
                  </span>
                  <span className="font-serif whitespace-nowrap">- {formatRupees(refund.amount)}</span>
                </div>
              ))}
              {order.invoice && (
                <Link
                  href={`/orders/${order.id}/invoice${token ? `?token=${token}` : ''}`}
                  className="inline-block text-xs font-bold uppercase tracking-wider text-brand-accent hover:underline"
                >
                  View invoice
                </Link>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="font-serif text-lg text-brand-dark flex items-center gap-2">
              <MapPin className="w-5 h-5 text-brand-accent" />
              Delivery Location
            </h2>
            <div className="bg-brand-light border border-[#EAE3DB] p-5 rounded-2xl space-y-4 text-sm">
              <div className="font-medium text-brand-dark border-b border-[#EAE3DB] pb-2 text-base">
                {order.customerName}
              </div>
              <div className="space-y-2 text-brand-dark/70">
                <div className="flex items-center space-x-2">
                  <Mail className="w-4 h-4 text-brand-dark/40 flex-shrink-0" />
                  <span className="break-all">{order.email}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Phone className="w-4 h-4 text-brand-dark/40 flex-shrink-0" />
                  <span>{order.phone}</span>
                </div>
                <div className="flex items-start space-x-2">
                  <MapPin className="w-4 h-4 text-brand-dark/40 mt-0.5 flex-shrink-0" />
                  <span className="leading-relaxed break-words min-w-0">{order.address}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {order.returnRequests.length > 0 && (
          <div className="space-y-4">
            <h2 className="font-serif text-lg text-brand-dark">Returns</h2>
            {order.returnRequests.map((request) => (
              <div key={request.id} className="bg-brand-light border border-[#EAE3DB] p-5 rounded-2xl text-sm text-brand-dark/80 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>Requested on {formatDate(request.createdAt)}</span>
                  <StatusBadge status={request.status} />
                </div>
                <ul>
                  {request.items.map((line) => (
                    <li key={line.id}>
                      {order.items.find((item) => item.id === line.orderItemId)?.title} × {line.quantity}
                    </li>
                  ))}
                </ul>
                <p className="text-xs">Reason: {request.reason}</p>
                {request.adminNote && <p className="text-xs">Our reply: {request.adminNote}</p>}
              </div>
            ))}
          </div>
        )}

        {canReturn && (
          <ReturnItems
            orderId={order.id}
            token={token}
            items={returnable}
            deadline={formatDate(deadline)}
          />
        )}
        {CANCELLABLE_STATUSES.includes(order.orderStatus) && (
          <CancelOrder orderId={order.id} token={token} willRefund={isPaid(order.paymentStatus)} />
        )}
      </div>
    </div>
  );
}
