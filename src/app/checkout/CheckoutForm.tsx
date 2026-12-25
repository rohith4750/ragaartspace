'use client';

import React, { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { ArrowLeft, CheckCircle2, CreditCard, Loader2, ShieldCheck, ShoppingBag } from 'lucide-react';
import { formatRupees } from '@/lib/money';
import { payForOrder } from '@/lib/pay';
import { INDIAN_STATES, lookupPincode } from '@/lib/pincode';
import { bagTotal, useCart } from '@/store/useCart';
import type { Artwork } from '@/types';
import { CheckoutError, forgetStartedOrder, startOrder } from './start-order';

const INPUT_CLASS =
  'w-full bg-brand-light border border-[#EAE3DB] rounded-xl px-4 py-3 text-sm focus:outline-hidden focus:border-brand-accent text-brand-dark';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-2">
      <span className="block text-xs uppercase tracking-wider text-brand-dark/70 font-semibold">
        {label}
      </span>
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
    router.push(`/orders/${orderId}?token=${token}`);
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
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-brand-accent" />
      </div>
    );
  }

  if (cartItems.length === 0 && step !== 'done') {
    return (
      <div className="max-w-2xl mx-auto px-6 py-20 text-center space-y-6">
        <div className="bg-brand-light w-16 h-16 rounded-full flex items-center justify-center mx-auto border border-[#EAE3DB]">
          <ShoppingBag className="w-8 h-8 text-brand-dark/40" />
        </div>
        <h1 className="font-serif text-2xl text-brand-dark">Your cart is empty</h1>
        <p className="text-sm text-brand-dark/60 max-w-sm mx-auto">
          {message || 'Please add artworks to your cart before proceeding to the checkout.'}
        </p>
        <Link
          href="/"
          className="inline-flex items-center space-x-2 bg-brand-accent hover:bg-brand-accent-hover text-white text-xs font-bold tracking-widest uppercase px-8 py-3.5 rounded-full transition-all duration-300 shadow-xs"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Go to Gallery</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-12 w-full flex-grow">
      <Link
        href="/"
        className="inline-flex items-center space-x-2 text-sm text-brand-dark/60 hover:text-brand-dark mb-8 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Return to Gallery</span>
      </Link>

      <h1 className="font-serif text-3xl text-brand-dark mb-10">Checkout</h1>

      {(message || !canPay) && (
        <div role="alert" className="bg-red-50 text-red-700 text-sm p-4 rounded-xl mb-6 border border-red-100">
          {message || 'Online payment is not available right now. Please try again later.'}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-8">
          <div className="bg-brand-card p-6 md:p-8 rounded-2xl border border-[#EAE3DB] space-y-6">
            <h2 className="font-serif text-xl text-brand-dark border-b border-[#F8F4EF] pb-3">
              Shipping & Contact Details
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Field label="Full Name">
                <input
                  type="text"
                  required
                  maxLength={100}
                  autoComplete="name"
                  value={details.customerName}
                  onChange={(e) => update({ customerName: e.target.value })}
                  className={INPUT_CLASS}
                  placeholder="e.g. Priya Sharma"
                />
              </Field>
              <Field label="Mobile Number">
                <input
                  type="tel"
                  required
                  autoComplete="tel"
                  value={details.phone}
                  onChange={(e) => update({ phone: e.target.value })}
                  className={INPUT_CLASS}
                  placeholder="e.g. 98765 43210"
                />
              </Field>
            </div>

            <Field label="Email Address">
              <input
                type="email"
                required
                maxLength={200}
                autoComplete="email"
                value={details.email}
                onChange={(e) => update({ email: e.target.value })}
                className={INPUT_CLASS}
                placeholder="We send your order updates here"
              />
            </Field>

            <Field label="Address">
              <textarea
                required
                rows={3}
                maxLength={400}
                autoComplete="street-address"
                value={details.street}
                onChange={(e) => update({ street: e.target.value })}
                className={`${INPUT_CLASS} resize-none`}
                placeholder="Flat / House no, Building, Street, Area"
              />
            </Field>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Field label="PIN Code">
                <input
                  type="text"
                  required
                  inputMode="numeric"
                  pattern="\d{6}"
                  title="6-digit PIN code"
                  autoComplete="postal-code"
                  value={details.pincode}
                  onChange={(e) => handlePincode(e.target.value)}
                  className={INPUT_CLASS}
                  placeholder="e.g. 560001"
                />
                {pincodeError && <span className="block text-xs text-red-600">{pincodeError}</span>}
              </Field>
              <Field label="City">
                <input
                  type="text"
                  required
                  maxLength={100}
                  autoComplete="address-level2"
                  value={details.city}
                  onChange={(e) => update({ city: e.target.value })}
                  className={INPUT_CLASS}
                  placeholder="e.g. Bengaluru"
                />
              </Field>
              <Field label="State">
                <select
                  required
                  autoComplete="address-level1"
                  value={details.state}
                  onChange={(e) => update({ state: e.target.value })}
                  className={INPUT_CLASS}
                >
                  <option value="">Choose a state</option>
                  {INDIAN_STATES.map((state) => (
                    <option key={state}>{state}</option>
                  ))}
                </select>
              </Field>
            </div>
          </div>

          <button
            type="submit"
            disabled={!canPay || step !== 'form'}
            className="w-full bg-brand-accent hover:bg-brand-accent-hover disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs font-bold tracking-widest uppercase py-4 rounded-full transition-all duration-300 shadow-md flex items-center justify-center space-x-2 cursor-pointer"
          >
            <CreditCard className="w-4 h-4" />
            <span>Pay {formatRupees(total)}</span>
          </button>
          <p className="flex items-center justify-center gap-1.5 text-xs text-brand-dark/60">
            <ShieldCheck className="w-4 h-4 text-brand-accent" />
            You pay securely with Razorpay: UPI, cards, net banking or wallets.
          </p>
        </form>

        <div className="lg:col-span-5 space-y-6">
          <div className="bg-brand-light p-6 md:p-8 rounded-2xl border border-[#EAE3DB] space-y-6">
            <h2 className="font-serif text-xl text-brand-dark border-b border-[#EAE3DB] pb-3">
              Order Summary
            </h2>

            <div className="space-y-4 max-h-64 overflow-y-auto pr-2">
              {cartItems.map((item) => (
                <div
                  key={`${item.artwork.id}-${item.finish}`}
                  className="flex justify-between items-center gap-3 text-sm"
                >
                  <div className="flex items-center space-x-3">
                    <span className="bg-brand-card w-12 h-12 rounded-lg border border-[#EAE3DB] overflow-hidden flex-shrink-0">
                      <img
                        src={item.artwork.imageUrl}
                        alt={item.artwork.title}
                        className="w-full h-full object-cover"
                      />
                    </span>
                    <div>
                      <span className="font-serif block text-brand-dark">{item.artwork.title}</span>
                      <span className="text-xs text-brand-dark/60">
                        {item.finish && `${item.finish}, `}Qty: {item.quantity}
                      </span>
                    </div>
                  </div>
                  <span className="font-serif font-medium text-brand-dark">
                    {formatRupees(item.artwork.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <hr className="border-[#EAE3DB]" />

            <div className="space-y-3 text-sm">
              <div className="flex justify-between text-brand-dark/70">
                <span>Shipping</span>
                <span className="text-brand-accent font-semibold uppercase text-xs tracking-wider">
                  Free Delivery
                </span>
              </div>
              <hr className="border-[#EAE3DB] border-dashed" />
              <div className="flex justify-between items-center text-brand-dark font-semibold text-base">
                <span>Total</span>
                <span className="font-serif text-lg">{formatRupees(total)}</span>
              </div>
              <p className="text-xs text-brand-dark/60">Includes all taxes.</p>
            </div>
          </div>
        </div>
      </div>

      {step !== 'form' && (
        <div
          role="status"
          className="fixed inset-0 z-50 flex items-center justify-center bg-brand-dark/40 backdrop-blur-xs px-4"
        >
          <div className="bg-brand-card p-8 rounded-3xl max-w-sm w-full border border-[#EAE3DB] shadow-2xl text-center space-y-6">
            <div className="w-16 h-16 mx-auto flex items-center justify-center bg-brand-light rounded-full border border-[#EAE3DB]">
              {step === 'paying' ? (
                <Loader2 className="w-8 h-8 animate-spin text-brand-accent" />
              ) : (
                <CheckCircle2 className="w-10 h-10 text-brand-accent" />
              )}
            </div>
            <div className="space-y-2">
              <h3 className="font-serif text-xl text-brand-dark">
                {step === 'paying' ? 'Waiting for your payment' : 'Thank you!'}
              </h3>
              <p className="text-xs text-brand-dark/60">
                {step === 'paying'
                  ? 'Please finish in the payment window, and keep this page open.'
                  : 'Opening your order...'}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
