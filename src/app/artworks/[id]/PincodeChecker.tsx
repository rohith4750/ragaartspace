'use client';

import React, { useState } from 'react';
import LocalShippingIcon from '@mui/icons-material/LocalShippingOutlined';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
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
          <LocalShippingIcon color="primary" />
          When will it arrive?
        </label>
        <span className="flex min-w-52 flex-1 items-start gap-2">
          <TextField
            id="pincode"
            size="small"
            autoComplete="postal-code"
            value={pincode}
            onChange={(e) => {
              setPincode(e.target.value.replace(/\D/g, ''));
              setError('');
            }}
            placeholder="PIN code"
            error={error !== ''}
            slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 6, 'aria-label': 'PIN code' } }}
          />
          <Button type="submit" variant="contained">
            Check
          </Button>
        </span>
      </form>
      {error && (
        <Alert severity="error" sx={{ mt: 1.5 }}>
          {error}
        </Alert>
      )}
      {result && (
        <Alert severity="success" role="status" sx={{ mt: 1.5 }}>
          Delivery to {result.place} between <strong>{result.dates}</strong>.
        </Alert>
      )}
    </div>
  );
}
