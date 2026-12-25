import type { Metadata } from 'next';
import { isRazorpayConfigured } from '@/lib/razorpay';
import CheckoutForm from './CheckoutForm';

export const metadata: Metadata = { title: 'Checkout | Raaga Artspace' };

// Reads the payment settings when the page is opened, not when the site is built.
export const dynamic = 'force-dynamic';

export default function CheckoutPage() {
  return <CheckoutForm canPay={isRazorpayConfigured()} />;
}
