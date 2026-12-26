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
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import TextField from '@mui/material/TextField';
import { useNotify } from '@/components/providers/NotifyProvider';
import { sendJson } from '@/lib/send-json';
import { RETURN_REASONS } from '@/lib/shop';

interface Props {
  orderId: string;
  token: string | null;
  items: { id: string; title: string; available: number }[];
  deadline: string;
}

export default function ReturnItems({ orderId, token, items, deadline }: Props) {
  const router = useRouter();
  const notify = useNotify();
  const [isOpen, setIsOpen] = useState(false);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');

  const chosen = items
    .map((item) => ({ orderItemId: item.id, quantity: quantities[item.id] ?? 0 }))
    .filter((line) => line.quantity > 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSending(true);
    try {
      await sendJson(`/api/orders/${orderId}/returns`, { token, reason, details, items: chosen });
      setIsOpen(false);
      setQuantities({});
      notify('We have your request. We will reply by email.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    }
    setIsSending(false);
    router.refresh();
  };

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <Button variant="outlined" color="inherit" onClick={() => setIsOpen(true)}>
        Return items
      </Button>
      <span>You can ask for a return until {deadline}.</span>

      <Dialog
        open={isOpen}
        onClose={() => !isSending && setIsOpen(false)}
        maxWidth="sm"
        fullWidth
        aria-labelledby="return-title"
      >
        <form onSubmit={handleSubmit}>
          <DialogTitle id="return-title">Return items</DialogTitle>
          <DialogContent className="space-y-4">
            <DialogContentText>
              Choose what you would like to send back. We will reply by email.
            </DialogContentText>

            {items.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-4">
                <span>{item.title}</span>
                <Select
                  size="small"
                  value={quantities[item.id] ?? 0}
                  onChange={(e) => setQuantities({ ...quantities, [item.id]: Number(e.target.value) })}
                  inputProps={{ 'aria-label': item.title }}
                  sx={{ minWidth: 130 }}
                >
                  {Array.from({ length: item.available + 1 }, (_, quantity) => (
                    <MenuItem key={quantity} value={quantity}>
                      {quantity === 0 ? 'Keep' : `Return ${quantity}`}
                    </MenuItem>
                  ))}
                </Select>
              </div>
            ))}

            <TextField
              select
              label="Reason"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
            >
              <option value="">Choose a reason</option>
              {RETURN_REASONS.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </TextField>
            <TextField
              label="Anything else we should know? (optional)"
              multiline
              minRows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              slotProps={{ htmlInput: { maxLength: 1000 } }}
            />
            {error && <Alert severity="error">{error}</Alert>}
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button color="inherit" onClick={() => setIsOpen(false)} disabled={isSending}>
              Close
            </Button>
            <Button type="submit" variant="contained" disabled={isSending || chosen.length === 0}>
              {isSending ? 'Sending...' : 'Ask for a return'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </div>
  );
}
