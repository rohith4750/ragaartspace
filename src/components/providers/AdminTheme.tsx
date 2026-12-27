'use client';

import React from 'react';
import GlobalStyles from '@mui/material/GlobalStyles';
import { ThemeProvider } from '@mui/material/styles';
import NotifyProvider from './NotifyProvider';
import { ADMIN_FONT_FAMILY, adminTheme } from './theme';

/** Gives the admin pages their compact look and Plus Jakarta Sans font (storefront unchanged). */
export default function AdminTheme({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider theme={adminTheme}>
      <GlobalStyles
        styles={{
          ':root': {
            '--font-text': ADMIN_FONT_FAMILY,
            '--font-title': ADMIN_FONT_FAMILY,
          },
          body: {
            fontFamily: ADMIN_FONT_FAMILY,
          },
        }}
      />
      <NotifyProvider>{children}</NotifyProvider>
    </ThemeProvider>
  );
}
