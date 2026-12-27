'use client';

import React, { useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import LockIcon from '@mui/icons-material/LockOutlined';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUserOutlined';
import Accordion from '@mui/material/Accordion';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';
import Alert from '@mui/material/Alert';
import Backdrop from '@mui/material/Backdrop';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import LinearProgress from '@mui/material/LinearProgress';
import Skeleton from '@mui/material/Skeleton';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Empty from '@/components/ui/Empty';
import Muggu from '@/components/ui/Muggu';
import NextLink from '@/components/ui/NextLink';
import Photo from '@/components/ui/Photo';
import { formatRupees } from '@/lib/money';
import { payForOrder } from '@/lib/pay';
import { INDIAN_STATES, lookupPincode } from '@/lib/pincode';
import { getTrafficSource } from '@/lib/track';
import { bagTotal, useCart } from '@/store/useCart';
import type { Artwork } from '@/types';
import { CheckoutError, forgetStartedOrder, startOrder } from './start-order';
import { useFieldErrors } from './use-field-errors';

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
  const { formProps, errorProps } = useFieldErrors();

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
        source: getTrafficSource(),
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
      <div aria-busy="true" className="wrap min-h-[70vh] flex-1 pt-5 lg:pt-9">
        <Skeleton variant="text" width={180} height={56} />
        <div className="mt-3 grid gap-x-10 gap-y-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <Skeleton variant="rounded" height={420} />
          <Skeleton variant="rounded" height={280} className="max-lg:hidden" />
        </div>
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
          <Button component={NextLink} href="/shop" variant="contained">
            Go to the shop
          </Button>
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
      <Typography variant="h1">Checkout</Typography>

      {(message || !canPay) && (
        <Alert severity="error" sx={{ mt: 1.5 }}>
          {message || 'Online payment is not available right now. Please try again later.'}
        </Alert>
      )}

      <div className="mt-3 grid items-start gap-x-10 gap-y-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        {/* On a phone the pieces are one line that opens. */}
        <Accordion className="rounded-3xl lg:hidden" sx={{ bgcolor: '#fff6e6', '&::before': { display: 'none' } }}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <span className="font-semibold">
              Your bag: {pieces} {pieces === 1 ? 'piece' : 'pieces'}
            </span>
            <span className="ml-auto mr-2 text-lg font-bold">{formatRupees(total)}</span>
          </AccordionSummary>
          <AccordionDetails>{summary}</AccordionDetails>
        </Accordion>

        <form
          onSubmit={handleSubmit}
          {...formProps}
          className="grid grid-cols-2 items-start gap-x-3 gap-y-4 pt-1.5 lg:gap-x-4"
        >
          <TextField
            label="Full name"
            required
            autoComplete="name"
            value={details.customerName}
            onChange={(e) => update({ customerName: e.target.value })}
            slotProps={{ htmlInput: { maxLength: 100 } }}
            className="col-span-2 md:col-span-1"
            {...errorProps('customerName')}
          />
          <TextField
            label="Mobile number"
            type="tel"
            required
            autoComplete="tel"
            value={details.phone}
            onChange={(e) => update({ phone: e.target.value })}
            placeholder="98765 43210"
            className="col-span-2 md:col-span-1"
            {...errorProps('phone')}
          />
          <TextField
            label="Email"
            type="email"
            required
            autoComplete="email"
            value={details.email}
            onChange={(e) => update({ email: e.target.value })}
            slotProps={{ htmlInput: { maxLength: 200 } }}
            className="col-span-2"
            {...errorProps('email', 'We send your order updates here')}
          />
          <TextField
            label="Address"
            required
            multiline
            minRows={2}
            autoComplete="street-address"
            value={details.street}
            onChange={(e) => update({ street: e.target.value })}
            slotProps={{ htmlInput: { maxLength: 400 } }}
            className="col-span-2"
            {...errorProps('street', 'House number, building, street, area')}
          />
          <TextField
            label="PIN code"
            required
            autoComplete="postal-code"
            value={details.pincode}
            onChange={(e) => handlePincode(e.target.value)}
            placeholder="560001"
            slotProps={{ htmlInput: { inputMode: 'numeric', pattern: '\\d{6}', title: '6-digit PIN code' } }}
            {...errorProps('pincode')}
            {...(pincodeError && { error: true, helperText: pincodeError })}
          />
          <TextField
            label="City"
            required
            autoComplete="address-level2"
            value={details.city}
            onChange={(e) => update({ city: e.target.value })}
            slotProps={{ htmlInput: { maxLength: 100 } }}
            {...errorProps('city')}
          />
          {/* The list of the browser itself, so that it can fill in the state. */}
          <TextField
            select
            label="State"
            required
            autoComplete="address-level1"
            value={details.state}
            onChange={(e) => update({ state: e.target.value })}
            slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
            className="col-span-2"
            {...errorProps('state')}
          >
            <option value="">Choose a state</option>
            {INDIAN_STATES.map((state) => (
              <option key={state}>{state}</option>
            ))}
          </TextField>

          <Button
            type="submit"
            variant="contained"
            size="large"
            disabled={!canPay || step !== 'form'}
            startIcon={<LockIcon />}
            className="col-span-2"
          >
            Pay {formatRupees(total)}
          </Button>
          <p className="col-span-2 flex items-start justify-center gap-2 text-[0.9375rem] leading-snug">
            <VerifiedUserIcon fontSize="small" color="success" />
            You pay securely with Razorpay: UPI, cards, net banking or wallets.
          </p>
        </form>

        <Card component="section" className="sticky top-[calc(var(--bar)+1.25rem)] max-lg:hidden">
          <CardContent>
          <Typography variant="h3" component="h2">Your bag</Typography>
          {summary}
          <p className="mt-1 flex items-baseline justify-between text-lg font-bold">
            <span>Total</span>
            <span className="text-2xl">{formatRupees(total)}</span>
          </p>
          <Typography variant="body2" color="textSecondary">Includes all taxes.</Typography>
          </CardContent>
        </Card>
      </div>

      {/* Not a dialog: that would keep the focus, and the payment window needs it. */}
      <Backdrop open={step !== 'form'} sx={{ zIndex: 'modal', px: 2 }}>
        {step !== 'form' && (
          <Card role="status" sx={{ width: '100%', maxWidth: '24rem', textAlign: 'center' }}>
            <LinearProgress />
            <CardContent sx={{ p: 3 }}>
              <Muggu drawing={step === 'paying' ? 5 : 6} className="mx-auto h-32 text-kumkum" />
              <Typography variant="h3" component="h2" sx={{ mt: 1.5 }}>
                {step === 'paying' ? 'Waiting for your payment' : 'Thank you!'}
              </Typography>
              <Typography sx={{ mt: 0.5 }}>
                {step === 'paying'
                  ? 'Please finish in the payment window, and keep this page open.'
                  : 'Opening your order...'}
              </Typography>
            </CardContent>
          </Card>
        )}
      </Backdrop>
    </div>
  );
}
