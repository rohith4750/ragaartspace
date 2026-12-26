'use client';

import React from 'react';
import Drawer from '@mui/material/Drawer';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  /** What screen readers call it. */
  label: string;
  side: 'left' | 'right';
  className?: string;
  children: React.ReactNode;
}

/** A panel that slides in over the page. The Escape key and a tap next to it close it. */
export default function Sheet({ isOpen, onClose, label, side, className = '', children }: Props) {
  return (
    <Drawer
      open={isOpen}
      onClose={onClose}
      anchor={side}
      slotProps={{
        paper: { 'aria-label': label, role: 'dialog', 'aria-modal': true, sx: {
            width: 'min(26rem, 92vw)',
            // Keeps clear of the camera and the bottom line of an iPhone.
            pb: 'env(safe-area-inset-bottom)',
            ...(side === 'left' ? { pl: 'env(safe-area-inset-left)' } : { pr: 'env(safe-area-inset-right)' }),
          },
        },
      }}
    >
      <div className={`flex h-full flex-col ${className}`}>{children}</div>
    </Drawer>
  );
}
