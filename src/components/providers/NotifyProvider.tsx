'use client';

import React, { createContext, useCallback, useContext, useState } from 'react';
import Alert, { type AlertColor } from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';

type Notify = (message: string, severity?: AlertColor) => void;

const NotifyContext = createContext<Notify>(() => {});

/** Gives a function that shows a short message at the bottom of the screen. */
export const useNotify = () => useContext(NotifyContext);

export default function NotifyProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [note, setNote] = useState<{ message: string; severity: AlertColor; id: number }>();

  const notify = useCallback<Notify>((message, severity = 'success') => {
    setNote((last) => ({ message, severity, id: (last?.id ?? 0) + 1 }));
    setIsOpen(true);
  }, []);

  return (
    <NotifyContext.Provider value={notify}>
      {children}
      <Snackbar
        key={note?.id}
        open={isOpen}
        autoHideDuration={4000}
        onClose={(_, reason) => reason !== 'clickaway' && setIsOpen(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        // Above the menu at the bottom of a phone.
        sx={{ bottom: { xs: 'calc(5rem + env(safe-area-inset-bottom))', md: 24 } }}
      >
        <Alert severity={note?.severity} variant="filled" onClose={() => setIsOpen(false)}>
          {note?.message}
        </Alert>
      </Snackbar>
    </NotifyContext.Provider>
  );
}
