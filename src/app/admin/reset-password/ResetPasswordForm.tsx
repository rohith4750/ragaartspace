'use client';

import React, { useState } from 'react';
import NextLink from 'next/link';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import PasswordField from '@/components/ui/PasswordField';
import AuthCard from '../AuthCard';

export default function ResetPasswordForm({ token }: { token: string }) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [error, setError] = useState(token ? '' : 'This link is incomplete. Please use the full link from your email.');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setError('');
    setIsLoading(true);
    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const data = await response.json();
      if (response.ok) setIsDone(true);
      else setError(data.error);
    } catch {
      setError('Something went wrong. Please check your connection and try again.');
    }
    setIsLoading(false);
  };

  const fields = [
    { id: 'new-password', label: 'New password', value: password, onChange: setPassword },
    { id: 'confirm-password', label: 'New password again', value: confirmPassword, onChange: setConfirmPassword },
  ];

  return (
    <AuthCard title="Choose a new password">
      <Stack spacing={2}>
        {error && <Alert severity="error">{error}</Alert>}

        {isDone ? (
          <Alert severity="success" role="status">
            Your password has been changed. You can now sign in with it.
          </Alert>
        ) : (
          <Stack component="form" spacing={2} onSubmit={handleSubmit}>
            {fields.map((field) => (
              <PasswordField
                key={field.id}
                id={field.id}
                label={field.label}
                required
                autoComplete="new-password"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                helperText={field.id === 'new-password' ? 'At least 6 characters' : undefined}
                slotProps={{ htmlInput: { minLength: 6 } }}
              />
            ))}
            <Button type="submit" variant="contained" size="large" disabled={!token} loading={isLoading}>
              Save password
            </Button>
          </Stack>
        )}

        <Stack direction="row" spacing={3} sx={{ justifyContent: 'center' }}>
          <Link component={NextLink} href="/admin/login" sx={{ py: 1 }}>
            Go to login
          </Link>
          {!isDone && (
            <Link component={NextLink} href="/admin/forgot-password" sx={{ py: 1 }}>
              Get a new link
            </Link>
          )}
        </Stack>
      </Stack>
    </AuthCard>
  );
}
