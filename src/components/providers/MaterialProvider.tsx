'use client';

import React from 'react';
import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import NotifyProvider from './NotifyProvider';
import theme from './theme';

export default function MaterialProvider({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <NotifyProvider>{children}</NotifyProvider>
    </ThemeProvider>
  );
}
