'use client';

import React from 'react';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';

interface Props {
  isOpen: boolean;
  title: string;
  text: React.ReactNode;
  /** What the red button says, such as "Delete". */
  action: string;
  isBusy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

/** Asks before something that cannot be undone. */
export default function ConfirmDialog({ isOpen, title, text, action, isBusy, onConfirm, onClose }: Props) {
  return (
    <Dialog open={isOpen} onClose={() => !isBusy && onClose()} maxWidth="xs" fullWidth aria-labelledby="confirm-title">
      <DialogTitle id="confirm-title">{title}</DialogTitle>
      <DialogContent>
        <DialogContentText component="div">{text}</DialogContentText>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button color="inherit" onClick={onClose} disabled={isBusy}>
          Go back
        </Button>
        <Button variant="contained" color="error" onClick={onConfirm} loading={isBusy}>
          {action}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
