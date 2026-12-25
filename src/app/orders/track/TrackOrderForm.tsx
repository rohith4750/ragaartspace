'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Loader2, Search } from 'lucide-react';
import { sendJson } from '@/lib/send-json';

const INPUT_CLASS =
  'w-full bg-brand-light border border-[#EAE3DB] rounded-xl px-4 py-3 text-sm focus:outline-hidden focus:border-brand-accent text-brand-dark';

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
    <div className="max-w-xl mx-auto px-6 py-20 flex-grow w-full flex flex-col justify-center">
      <div className="bg-brand-card rounded-3xl p-8 border border-[#EAE3DB] shadow-xs space-y-6">
        <div className="bg-brand-light w-14 h-14 rounded-full flex items-center justify-center mx-auto border border-[#EAE3DB]">
          <Search className="w-6 h-6 text-brand-dark/50" />
        </div>
        <div className="space-y-2 text-center">
          <h1 className="font-serif text-2xl text-brand-dark">Track Your Order</h1>
          <p className="text-xs text-brand-dark/60 max-w-sm mx-auto leading-relaxed">
            Enter the order number from your confirmation email, and the email address you used.
          </p>
        </div>

        {error && (
          <div role="alert" className="bg-red-50 text-red-700 text-xs p-3 rounded-lg border border-red-100 text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block space-y-2">
            <span className="block text-xs font-semibold text-brand-dark/70">Order number</span>
            <input
              type="text"
              required
              placeholder="e.g. 3F9A1C20"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              className={INPUT_CLASS}
            />
          </label>
          <label className="block space-y-2">
            <span className="block text-xs font-semibold text-brand-dark/70">Email address</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={INPUT_CLASS}
            />
          </label>
          <button
            type="submit"
            disabled={isSearching}
            className="w-full bg-brand-accent hover:bg-brand-accent-hover text-white text-xs font-bold tracking-widest uppercase py-3.5 rounded-full transition-colors flex items-center justify-center cursor-pointer"
          >
            {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>Find my order</span>}
          </button>
        </form>

        <div className="border-t border-[#F8F4EF] pt-4 text-center">
          <Link
            href={session ? '/orders' : '/login?callbackUrl=/orders'}
            className="text-xs text-brand-accent font-semibold hover:underline"
          >
            {session ? 'See all my orders' : 'Have an account? Log in to see your orders'}
          </Link>
        </div>
      </div>
    </div>
  );
}
