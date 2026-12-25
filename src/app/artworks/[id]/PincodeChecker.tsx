'use client';

import React, { useState } from 'react';
import { Truck } from 'lucide-react';
import { estimateDelivery, lookupPincode } from '@/lib/pincode';

const formatDay = (date: Date) =>
  date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });

export default function PincodeChecker({ shopState }: { shopState?: string }) {
  const [pincode, setPincode] = useState('');
  const [result, setResult] = useState<{ place: string; dates: string } | null>(null);
  const [error, setError] = useState('');

  const handleCheck = (e: React.FormEvent) => {
    e.preventDefault();
    const found = lookupPincode(pincode);
    if (!found.ok) {
      setError(found.error);
      setResult(null);
      return;
    }
    const { earliest, latest } = estimateDelivery(found.state, shopState);
    setError('');
    setResult({
      place: `${pincode} (${found.state})`,
      dates: `${formatDay(earliest)} and ${formatDay(latest)}`,
    });
  };

  return (
    <div className="mt-5 rounded-3xl bg-rice p-4">
      <form onSubmit={handleCheck} className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <label htmlFor="pincode" className="flex items-center gap-2 font-semibold">
          <Truck className="h-5 w-5 text-kumkum" />
          When will it arrive?
        </label>
        <span className="flex min-w-52 flex-1 gap-2">
          <input
            id="pincode"
            type="text"
            inputMode="numeric"
            autoComplete="postal-code"
            aria-label="PIN code"
            maxLength={6}
            value={pincode}
            onChange={(e) => {
              setPincode(e.target.value.replace(/\D/g, ''));
              setError('');
            }}
            placeholder="PIN code"
            className="field min-w-0 flex-1"
          />
          <button type="submit" className="btn btn-red px-5">
            Check
          </button>
        </span>
      </form>
      {error && (
        <p role="alert" className="mt-2 font-medium text-kumkum">
          {error}
        </p>
      )}
      {result && (
        <p role="status" className="mt-2 leading-snug">
          Delivery to {result.place} between <strong>{result.dates}</strong>.
        </p>
      )}
    </div>
  );
}
