'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import TextField from '@mui/material/TextField';
import { sendJson } from '@/lib/send-json';

interface Props {
  orderId: string;
  token: string | null;
  willRefund: boolean;
}

export default function CancelOrder({ orderId, token, willRefund }: Props) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSending(true);
    try {
      await sendJson(`/api/orders/${orderId}/cancel`, { token, reason });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    }
    setIsSending(false);
    router.refresh();
  };

  return (
    <>
      <Button variant="text" onClick={() => setIsOpen(true)}>
        Cancel this order
      </Button>
      <Dialog
        open={isOpen}
        onClose={() => !isSending && setIsOpen(false)}
        maxWidth="xs"
        fullWidth
        aria-labelledby="cancel-title"
      >
        <form onSubmit={handleSubmit}>
          <DialogTitle id="cancel-title">Cancel this order?</DialogTitle>
          <DialogContent>
            <DialogContentText>
              {willRefund
                ? 'We will refund the full amount to the account you paid from. Banks usually take 5 to 7 working days.'
                : 'You have not been charged for this order.'}
            </DialogContentText>
            <TextField
              label="Reason (optional)"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              slotProps={{ htmlInput: { maxLength: 300 } }}
              sx={{ mt: 2 }}
            />
            {error && (
              <Alert severity="error" sx={{ mt: 2 }}>
                {error}
              </Alert>
            )}
          </DialogContent>
          <DialogActions sx={{ flexWrap: 'wrap', gap: 1, px: 3, pb: 2.5 }}>
            <Button color="inherit" onClick={() => setIsOpen(false)} disabled={isSending}>
              Keep my order
            </Button>
            <Button type="submit" variant="contained" disabled={isSending}>
              {isSending ? 'Cancelling...' : 'Yes, cancel it'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </>
  );
}
