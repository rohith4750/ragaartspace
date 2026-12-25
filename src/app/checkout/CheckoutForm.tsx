'use client';

import React, { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { ChevronDown, Loader2, ShieldCheck } from 'lucide-react';
import Empty from '@/components/ui/Empty';
import Muggu from '@/components/ui/Muggu';
import Photo from '@/components/ui/Photo';
import { formatRupees } from '@/lib/money';
import { payForOrder } from '@/lib/pay';
import { INDIAN_STATES, lookupPincode } from '@/lib/pincode';
import { bagTotal, useCart } from '@/store/useCart';
import type { Artwork } from '@/types';
import { CheckoutError, forgetStartedOrder, startOrder } from './start-order';

interface FieldProps {
  label: string;
  className?: string;
  children: React.ReactNode;
}

function Field({ label, className = '', children }: FieldProps) {
  return (
    <label className={`block min-w-0 ${className}`}>
      <span className="label">{label}</span>
      {children}
    </label>
  );
}

const neverChanges = () => () => {};

export default function CheckoutForm({ canPay }: { canPay: boolean }) {
  const router = useRouter();
  const { data: session } = useSession();
  const { cartItems, clearCart, refreshArtworks } = useCart();
  // The bag is kept in the browser, so the server can't show it.
  const isInBrowser = useSyncExternalStore(neverChanges, () => true, () => false);

  const [entered, setEntered] = useState<Partial<Record<string, string>>>({});
  const [step, setStep] = useState<'form' | 'paying' | 'done'>('form');
  const [message, setMessage] = useState('');

  const details = {
    customerName: entered.customerName ?? session?.user?.name ?? '',
    email: entered.email ?? session?.user?.email ?? '',
    phone: entered.phone ?? '',
    street: entered.street ?? '',
    pincode: entered.pincode ?? '',
    city: entered.city ?? '',
    state: entered.state ?? '',
  };
  const update = (change: Partial<typeof details>) =>
    setEntered((current) => ({ ...current, ...change }));

  const place = lookupPincode(details.pincode);
  const pincodeError = details.pincode.length === 6 && !place.ok ? place.error : '';
  const total = bagTotal(cartItems);

  const handlePincode = (value: string) => {
    const pincode = value.replace(/\D/g, '').slice(0, 6);
    const found = lookupPincode(pincode);
    update({ pincode, ...(found.ok && { state: found.state }) });
  };

  const openOrder = (orderId: string, token: string) => {
    setStep('done');
    forgetStartedOrder();
    clearCart();
    router.push(`/orders/${orderId}?token=${token}&thanks=1`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');
    setStep('paying');
    try {
      const { orderId, token, payment } = await startOrder({
        ...details,
        items: cartItems.map(({ artwork, finish, quantity }) => ({
          artworkId: artwork.id,
          finish,
          quantity,
        })),
        expectedTotal: total,
      });
      const outcome = await payForOrder(orderId, token, payment);
      if (outcome !== 'not-paid') return openOrder(orderId, token);
      setMessage('Your payment was not completed. Your bag is saved, so you can try again.');
    } catch (error) {
      if (error instanceof CheckoutError) {
        const { code, artworks, orderId, token } = error.details;
        if (code === 'ALREADY_PAID') return openOrder(String(orderId), String(token));
        if (code === 'BAG_CHANGED') refreshArtworks(artworks as Artwork[]);
      }
      setMessage(error instanceof Error ? error.message : 'Something went wrong. Please try again.');
    }
    setStep('form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!isInBrowser) {
    return (
      <div className="flex min-h-[70vh] flex-1 items-center justify-center">
        <Loader2 className="h-9 w-9 animate-spin text-kumkum" />
      </div>
    );
  }

  if (cartItems.length === 0 && step !== 'done') {
    return (
      <div className="flex flex-1 items-center py-4">
        <Empty
          title="Your bag is empty"
          text={message || 'Find a piece you love, and add it to your bag first.'}
          muggu={4}
        >
          <Link href="/shop" className="btn btn-red">
            Go to the shop
          </Link>
        </Empty>
      </div>
    );
  }

  const pieces = cartItems.reduce((sum, { quantity }) => sum + quantity, 0);
  const summary = (
    <>
      <ul className="max-h-72 divide-y divide-edge overflow-y-auto">
        {cartItems.map((item) => (
          <li key={`${item.artwork.id}-${item.finish}`} className="flex items-center gap-3 py-2.5">
            <Photo
              src={item.artwork.imageUrl}
              alt=""
              sizes="4rem"
              className="h-16 w-13 shrink-0 rounded-xl bg-rice object-cover"
            />
            <span className="min-w-0 flex-1 leading-snug">
              <span className="block font-semibold">{item.artwork.title}</span>
              <span className="text-[0.9375rem] text-ink/75">
                {item.finish && `${item.finish}, `}Quantity: {item.quantity}
              </span>
            </span>
            <span className="font-semibold">{formatRupees(item.artwork.price * item.quantity)}</span>
          </li>
        ))}
      </ul>
      <p className="flex justify-between border-t border-edge pt-3">
        <span>Delivery</span>
        <span className="font-semibold text-leaf">Free</span>
      </p>
    </>
  );

  return (
    <div className="wrap flex-1 pb-8 pt-5 lg:pb-12 lg:pt-9">
      <h1 className="title">Checkout</h1>

      {(message || !canPay) && (
        <p role="alert" className="problem mt-3">
          {message || 'Online payment is not available right now. Please try again later.'}
        </p>
      )}

      <div className="mt-3 grid items-start gap-x-10 gap-y-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        {/* On a phone the pieces are one line that opens. */}
        <details className="fold group rounded-3xl bg-rice px-4 lg:hidden">
          <summary className="flex min-h-13 cursor-pointer list-none items-center gap-2 font-semibold [&::-webkit-details-marker]:hidden">
            Your bag: {pieces} {pieces === 1 ? 'piece' : 'pieces'}
            <ChevronDown className="h-5 w-5 transition-transform group-open:rotate-180" />
            <span className="ml-auto text-lg font-bold">{formatRupees(total)}</span>
          </summary>
          <div className="pb-4">{summary}</div>
        </details>

        <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-x-3 gap-y-3.5 lg:gap-x-4">
          <Field label="Full name" className="col-span-2 md:col-span-1">
            <input
              type="text"
              required
              maxLength={100}
              autoComplete="name"
              value={details.customerName}
              onChange={(e) => update({ customerName: e.target.value })}
              className="field"
            />
          </Field>
          <Field label="Mobile number" className="col-span-2 md:col-span-1">
            <input
              type="tel"
              required
              autoComplete="tel"
              value={details.phone}
              onChange={(e) => update({ phone: e.target.value })}
              className="field"
              placeholder="98765 43210"
            />
          </Field>
          <Field label="Email" className="col-span-2">
            <input
              type="email"
              required
              maxLength={200}
              autoComplete="email"
              value={details.email}
              onChange={(e) => update({ email: e.target.value })}
              className="field"
              placeholder="We send your order updates here"
            />
          </Field>
          <Field label="Address" className="col-span-2">
            <textarea
              required
              rows={2}
              maxLength={400}
              autoComplete="street-address"
              value={details.street}
              onChange={(e) => update({ street: e.target.value })}
              className="field"
              placeholder="House number, building, street, area"
            />
          </Field>
          <Field label="PIN code">
            <input
              type="text"
              required
              inputMode="numeric"
              pattern="\d{6}"
              title="6-digit PIN code"
              autoComplete="postal-code"
              value={details.pincode}
              onChange={(e) => handlePincode(e.target.value)}
              className="field"
              placeholder="560001"
            />
            {pincodeError && <span className="mt-1 block font-medium text-kumkum">{pincodeError}</span>}
          </Field>
          <Field label="City">
            <input
              type="text"
              required
              maxLength={100}
              autoComplete="address-level2"
              value={details.city}
              onChange={(e) => update({ city: e.target.value })}
              className="field"
            />
          </Field>
          <Field label="State" className="col-span-2">
            <select
              required
              autoComplete="address-level1"
              value={details.state}
              onChange={(e) => update({ state: e.target.value })}
              className="field"
            >
              <option value="">Choose a state</option>
              {INDIAN_STATES.map((state) => (
                <option key={state}>{state}</option>
              ))}
            </select>
          </Field>

          <button type="submit" disabled={!canPay || step !== 'form'} className="btn btn-red col-span-2 mt-1.5">
            Pay {formatRupees(total)}
          </button>
          <p className="col-span-2 flex items-start justify-center gap-2 text-[0.9375rem] leading-snug">
            <ShieldCheck className="h-5 w-5 shrink-0 text-leaf" />
            You pay securely with Razorpay: UPI, cards, net banking or wallets.
          </p>
        </form>

        <section className="sticky top-[calc(var(--bar)+1.25rem)] rounded-3xl bg-rice p-6 max-lg:hidden">
          <h2 className="title-small">Your bag</h2>
          {summary}
          <p className="mt-1 flex items-baseline justify-between text-lg font-bold">
            <span>Total</span>
            <span className="text-2xl">{formatRupees(total)}</span>
          </p>
          <p className="text-[0.9375rem] text-ink/75">Includes all taxes.</p>
        </section>
      </div>

      {step !== 'form' && (
        <div role="status" className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 px-4">
          <div className="card w-full max-w-sm p-6 text-center">
            <Muggu drawing={step === 'paying' ? 5 : 6} className="mx-auto h-32 text-kumkum" />
            <h2 className="title-small mt-3">{step === 'paying' ? 'Waiting for your payment' : 'Thank you!'}</h2>
            <p className="mt-1">
              {step === 'paying'
                ? 'Please finish in the payment window, and keep this page open.'
                : 'Opening your order...'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
