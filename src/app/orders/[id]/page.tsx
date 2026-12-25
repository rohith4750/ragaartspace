import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight, Check, ClipboardList, Package, Truck } from 'lucide-react';
import StatusBadge from '@/components/orders/StatusBadge';
import PageHeader from '@/components/ui/PageHeader';
import Petals from '@/components/ui/Petals';
import Photo from '@/components/ui/Photo';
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
  searchParams: Promise<{ token?: string | string[]; thanks?: string | string[] }>;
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
  { label: 'Placed', desc: 'We have your order.', icon: ClipboardList },
  { label: 'Processing', desc: 'We are getting your package ready.', icon: Package },
  { label: 'Shipped', desc: 'Your package is with the courier.', icon: Truck },
  { label: 'Delivered', desc: 'Your package has arrived. Enjoy it!', icon: Check },
];

/** Explains where the order stands when it is not simply on its way. */
function statusNote(order: FullOrder) {
  switch (order.orderStatus) {
    case ORDER_STATUS.AWAITING_PAYMENT:
      return `We are holding your items until ${formatTime(order.paymentDueAt!)}. Please pay before then. If you have already paid, wait a minute and refresh this page. Please do not pay twice.`;
    case ORDER_STATUS.EXPIRED:
      return 'This order was not paid for in time, so the items are back on sale. You are welcome to order them again.';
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

  // The checkout sends people here with ?thanks=, right after they paid. They may open
  // the same address again later, when the order is already on its way.
  const isNew = query.thanks !== undefined && currentStep === 0;

  return (
    <>
      {isNew && <Petals />}
      <PageHeader
        title={isNew ? 'Thank you!' : `Order #${orderNumber(order.id)}`}
        text={
          isNew
            ? `Your order #${orderNumber(order.id)} is placed. Updates come to ${order.email}.`
            : `Placed on ${formatDate(order.createdAt)}`
        }
        color={isNew ? 'bg-turmeric' : 'bg-sky'}
        muggu={16}
      >
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
          <StatusBadge status={order.orderStatus} />
          {(isPaid(order.paymentStatus) || currentStep >= 0) && (
            <span className="flex items-center gap-1.5">
              Payment: <StatusBadge status={order.paymentStatus} />
            </span>
          )}
        </div>
      </PageHeader>

      <div className="wrap grid flex-1 items-start gap-4 py-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-6 lg:py-8">
        <div className="min-w-0 space-y-4 lg:space-y-6">
          {note && (
            <div className="space-y-3 rounded-3xl bg-rice p-4 leading-relaxed lg:p-6">
              <p>{note}</p>
              {payment && <PayNow orderId={order.id} token={token} payment={payment} />}
            </div>
          )}

          {currentStep >= 0 && (
            <section className="card p-4 lg:p-6">
              <h2 className="sr-only">Where your order is</h2>
              <ol className="grid grid-cols-4">
                {STEPS.map(({ label, icon: Icon }, index) => {
                  const isDone = index <= currentStep;
                  return (
                    <li
                      key={label}
                      aria-current={index === currentStep ? 'step' : undefined}
                      className="relative flex flex-col items-center gap-1.5 text-center text-sm font-semibold md:text-base"
                    >
                      {index > 0 && (
                        <span
                          aria-hidden="true"
                          className={`absolute right-1/2 top-5.5 h-1 w-full ${isDone ? 'bg-leaf' : 'bg-edge'}`}
                        />
                      )}
                      <span
                        className={`relative z-1 flex h-12 w-12 items-center justify-center rounded-full ${isDone ? 'bg-leaf text-rice' : 'bg-edge text-ink/70'} ${index === currentStep ? 'ring-4 ring-turmeric' : ''}`}
                      >
                        <Icon className="h-6 w-6" />
                      </span>
                      {label}
                    </li>
                  );
                })}
              </ol>
              <p className="mt-3 text-center">{STEPS[currentStep].desc}</p>
              {shipment && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-2xl bg-rice p-3.5">
                  <p className="leading-snug">
                    <strong>{shipment.courierPartner}</strong>
                    <span className="block">
                      Tracking ID: <span className="select-all break-all font-semibold">{shipment.trackingId}</span>
                    </span>
                    <span className="block">Courier status: {shipment.currentStatus}</span>
                  </p>
                  <a
                    href={courierTrackingUrl(shipment.courierPartner, shipment.trackingId)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-red"
                  >
                    Track package
                    <ArrowUpRight className="h-5 w-5" />
                  </a>
                </div>
              )}
            </section>
          )}

          <section className="card p-4 lg:p-6">
            <h2 className="title-small">Your pieces</h2>
            <ul className="divide-y divide-edge">
              {order.items.map((item) => (
                <li key={item.id} className="flex items-center gap-3.5 py-3">
                  <Photo
                    src={item.imageUrl}
                    alt={item.title}
                    sizes="5rem"
                    className="h-20 w-16 shrink-0 rounded-2xl bg-rice object-cover"
                  />
                  <span className="min-w-0 flex-1 leading-snug">
                    <span className="block font-semibold">{item.title}</span>
                    <span className="block text-ink/75">
                      {[item.finish, item.dimensions].filter(Boolean).join(', ')}
                    </span>
                    <span className="block text-ink/75">Quantity: {item.quantity}</span>
                  </span>
                  <span className="font-bold">{formatRupees(item.unitPrice * item.quantity)}</span>
                </li>
              ))}
            </ul>
            <div className="space-y-2 border-t border-edge pt-3">
              <p className="flex justify-between text-lg font-bold">
                <span>{isPaid(order.paymentStatus) ? 'Total paid' : 'Total'}</span>
                <span>{formatRupees(order.amount)}</span>
              </p>
              {order.refunds.map((refund) => (
                <p key={refund.id} className="flex justify-between gap-3">
                  <span>
                    Refund
                    <span className="block text-[0.9375rem] text-ink/75">
                      {refund.status === REFUND_STATUS.PROCESSED && refund.processedAt
                        ? `Sent on ${formatDate(refund.processedAt)}. Banks can take 5 to 7 working days.`
                        : 'We are processing it.'}
                    </span>
                  </span>
                  <span className="whitespace-nowrap font-bold">- {formatRupees(refund.amount)}</span>
                </p>
              ))}
              {order.invoice && (
                <Link
                  href={`/orders/${order.id}/invoice${token ? `?token=${token}` : ''}`}
                  className="link inline-block py-2"
                >
                  View invoice
                </Link>
              )}
            </div>
          </section>
        </div>

        <div className="min-w-0 space-y-4 lg:space-y-6">
          <section className="card p-4 leading-relaxed lg:p-6">
            <h2 className="title-small mb-1">Where we send it</h2>
            <p className="font-semibold">{order.customerName}</p>
            <p className="break-words">{order.address}</p>
            <p>{order.phone}</p>
            <p className="break-all">{order.email}</p>
          </section>

          {order.returnRequests.length > 0 && (
            <section className="card p-4 lg:p-6">
              <h2 className="title-small">Returns</h2>
              <ul className="divide-y divide-edge">
                {order.returnRequests.map((request) => (
                  <li key={request.id} className="space-y-1 py-3 last:pb-0">
                    <p className="flex flex-wrap items-center justify-between gap-2">
                      Requested on {formatDate(request.createdAt)}
                      <StatusBadge status={request.status} />
                    </p>
                    <ul>
                      {request.items.map((line) => (
                        <li key={line.id}>
                          {order.items.find((item) => item.id === line.orderItemId)?.title} × {line.quantity}
                        </li>
                      ))}
                    </ul>
                    <p>Reason: {request.reason}</p>
                    {request.adminNote && <p>Our reply: {request.adminNote}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {canReturn && (
            <ReturnItems orderId={order.id} token={token} items={returnable} deadline={formatDate(deadline)} />
          )}
          {CANCELLABLE_STATUSES.includes(order.orderStatus) && (
            <CancelOrder orderId={order.id} token={token} willRefund={isPaid(order.paymentStatus)} />
          )}
        </div>
      </div>
    </>
  );
}
