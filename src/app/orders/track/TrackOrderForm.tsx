'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import MuiLink from '@mui/material/Link';
import TextField from '@mui/material/TextField';
import NextLink from '@/components/ui/NextLink';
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
            <Alert severity="error" className="md:col-span-2">
              {error}
            </Alert>
          )}
          <TextField
            label="Order number"
            required
            placeholder="e.g. 3F9A1C20"
            autoComplete="off"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            slotProps={{ htmlInput: { autoCapitalize: 'characters' } }}
          />
          <TextField
            label="Your email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Button
            type="submit"
            variant="contained"
            size="large"
            loading={isSearching}
            loadingPosition="end"
            endIcon={<ArrowForwardIcon />}
          >
            Find my order
          </Button>
          <p className="flex min-h-11 items-center max-md:justify-center">
            <MuiLink
              component={NextLink}
              href={session ? '/orders' : '/login?callbackUrl=/orders'}
              sx={{ fontWeight: 600 }}
            >
              {session ? 'See all my orders' : 'Have an account? Log in'}
            </MuiLink>
          </p>
        </form>
      </div>
    </>
  );
}
