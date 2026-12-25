'use client';

import React, { useState } from 'react';
import { Truck, CheckCircle2, MapPin } from 'lucide-react';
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
    <div className="border-t border-[#EAE3DB] pt-5 space-y-3">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-brand-dark">
        <span>Delivery Options</span>
        <Truck className="w-4 h-4 text-brand-accent" />
      </div>

      <form onSubmit={handleCheck} className="flex items-center gap-2 max-w-xs">
        <div className="relative flex-grow">
          <MapPin className="w-3.5 h-3.5 text-brand-dark/40 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            inputMode="numeric"
            aria-label="PIN code"
            maxLength={6}
            value={pincode}
            onChange={(e) => {
              setPincode(e.target.value.replace(/\D/g, ''));
              setError('');
            }}
            placeholder="Enter pincode"
            className="w-full bg-brand-light border border-[#EAE3DB] focus:border-brand-accent rounded-md pl-8 pr-3 py-2 text-xs text-brand-dark focus:outline-hidden"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2 rounded-md border border-brand-accent text-brand-accent hover:bg-brand-accent hover:text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
        >
          Check
        </button>
      </form>

      {error && <p role="alert" className="text-xs text-red-600">{error}</p>}

      {result ? (
        <div className="bg-brand-light/70 border border-[#EAE3DB] rounded-lg p-3 space-y-1.5 text-xs text-brand-dark/80">
          <div className="flex items-center gap-1.5 font-semibold text-brand-dark">
            <CheckCircle2 className="w-4 h-4 text-brand-accent shrink-0" />
            <span>
              Estimated delivery to {result.place}: between{' '}
              <span className="font-bold">{result.dates}</span>
            </span>
          </div>
          <p className="text-[11px] text-brand-dark/60 pl-5">
            Free insured safe packaging &bull; Protective corner-guarded box
          </p>
        </div>
      ) : (
        <p className="text-[11px] text-brand-dark/55">
          Please enter your PIN code to check delivery time &amp; safe-shipping availability.
        </p>
      )}
    </div>
  );
}
