'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { ArrowRight, Loader2 } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import { sendJson } from '@/lib/send-json';

export default function TrackOrderForm({ initialNumber }: { initialNumber: string }) {
  const router = useRouter();
  const { data: session } = useSession();
  const [orderNumber, setOrderNumber] = useState(initialNumber);
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSearching(true);
    try {
      const { url } = await sendJson('/api/orders/track', { orderNumber, email });
      router.push(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
      setIsSearching(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Track your order"
        text="You will find the order number in our email to you."
        color="bg-sky"
        muggu={16}
      />
      <div className="wrap flex-1 py-6 lg:py-9">
        <form onSubmit={handleSubmit} className="grid max-w-3xl gap-x-4 gap-y-3.5 md:grid-cols-2">
          {error && (
            <p role="alert" className="problem md:col-span-2">
              {error}
            </p>
          )}
          <label className="block">
            <span className="label">Order number</span>
            <input
              type="text"
              required
              placeholder="e.g. 3F9A1C20"
              autoCapitalize="characters"
              autoComplete="off"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              className="field"
            />
          </label>
          <label className="block">
            <span className="label">Your email</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="field"
            />
          </label>
          <button type="submit" disabled={isSearching} className="btn btn-red">
            Find my order
            {isSearching ? <Loader2 className="h-5 w-5 animate-spin" /> : <ArrowRight className="h-5 w-5" />}
          </button>
          <p className="flex min-h-11 items-center max-md:justify-center">
            <Link href={session ? '/orders' : '/login?callbackUrl=/orders'} className="link">
              {session ? 'See all my orders' : 'Have an account? Log in'}
            </Link>
          </p>
        </form>
      </div>
    </>
  );
}
