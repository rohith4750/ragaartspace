'use client';

import React, { useState } from 'react';
import NextLink from 'next/link';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import AuthCard from '../AuthCard';

export default function AdminForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to send reset link');
      } else {
        setMessage(data.message || 'If the admin email exists, a reset link will be sent.');
      }
    } catch (err) {
      setError((err as Error).message || 'Unexpected error');
    }
    setIsLoading(false);
  };

  return (
    <AuthCard title="Forgot your password?" text="We will email you a link to choose a new one.">
      <Stack component="form" spacing={2} onSubmit={handleSubmit}>
        {error && <Alert severity="error">{error}</Alert>}
        {message && (
          <Alert severity="success" role="status">
            {message}
          </Alert>
        )}
        <TextField
          label="Email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Button type="submit" variant="contained" size="large" loading={isLoading}>
          Send reset link
        </Button>
        <Link component={NextLink} href="/admin/login" sx={{ alignSelf: 'center', py: 1 }}>
          Back to login
        </Link>
      </Stack>
    </AuthCard>
  );
}
