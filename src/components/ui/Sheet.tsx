'use client';

import React, { useEffect, useRef } from 'react';
import styles from './sheet.module.css';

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
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current!;
    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen) dialog.close();
  }, [isOpen]);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onClose={onClose}
      // A tap next to the panel lands on the dialog itself.
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={`${styles.sheet} ${styles[side]}`}
    >
      <div className={`flex h-full flex-col ${className}`}>
        {children}
      </div>
    </dialog>
  );
}
