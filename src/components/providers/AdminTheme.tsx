'use client';

import React from 'react';
import { ThemeProvider } from '@mui/material/styles';
import NotifyProvider from './NotifyProvider';
import { adminTheme } from './theme';

/** Gives the admin pages their compact look. */
export default function AdminTheme({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider theme={adminTheme}>
      <NotifyProvider>{children}</NotifyProvider>
    </ThemeProvider>
  );
}
