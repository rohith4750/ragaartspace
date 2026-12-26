'use client';

import React, { useEffect, useState, Suspense } from 'react';
import Image from 'next/image';
import NextLink from 'next/link';
import { signIn, useSession } from 'next-auth/react';
import MailOutlined from '@mui/icons-material/MailOutlined';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import InputAdornment from '@mui/material/InputAdornment';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import PasswordField from '@/components/ui/PasswordField';
import { hasRole, homeOf, TEAM } from '@/lib/roles';
import { IS_ADMIN_ONLY } from '@/lib/site';
import AuthCard from '../AuthCard';

function AdminLoginPageContent() {
  const { data: session, status } = useSession();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // The admin website has nothing for someone who left the team, so they can use another account.
  const isSignedIn = status === 'authenticated' && (!IS_ADMIN_ONLY || hasRole(session.user?.role, TEAM));

  useEffect(() => {
    if (isSignedIn) window.location.href = homeOf(session?.user?.role);
  }, [isSignedIn, session]);

  // Show spinner while loading OR while already authenticated (redirect pending)
  if (status === 'loading' || isSignedIn) return <Waiting />;

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsLoading(true);
    try {
      const res = await signIn('credentials', { email, password, redirect: false });
      if (res?.error) {
        setErrorMsg(res.error);
        setIsLoading(false);
      } else {
        // Fetch session info immediately to determine the user's role
        const sessionRes = await fetch('/api/auth/session');
        const sessionData = await sessionRes.json();
        window.location.href = homeOf(sessionData?.user?.role);
      }
    } catch {
      setErrorMsg('Login failed. Please try again.');
      setIsLoading(false);
    }
  };

  return (
    <Box sx={{ flex: 1, display: 'grid', gridTemplateColumns: { md: '1fr 1fr' } }}>
      <Stack
        spacing={2}
        sx={{
          display: { xs: 'none', md: 'flex' },
          alignItems: 'center',
          justifyContent: 'center',
          p: 6,
          bgcolor: 'primary.dark',
          color: 'primary.contrastText',
        }}
      >
        <Image src="/logo.jpg" alt="" width={140} height={140} className="rounded-full" />
        <Typography variant="h4" component="p">
          Raaga Artspace
        </Typography>
        <Typography align="center">
          “Art is the lie that enables us to realize the truth.” – Pablo Picasso
        </Typography>
      </Stack>
      <AuthCard title="Admin login" text="Log in to manage the shop.">
        <Stack component="form" spacing={2} onSubmit={handleLoginSubmit}>
          {errorMsg && <Alert severity="error">{errorMsg}</Alert>}
          <TextField
            label="Email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <MailOutlined />
                  </InputAdornment>
                ),
              },
            }}
          />
          <PasswordField
            label="Password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <Button type="submit" variant="contained" size="large" loading={isLoading}>
            Log in
          </Button>
          <Link component={NextLink} href="/admin/forgot-password" sx={{ alignSelf: 'center', py: 1 }}>
            Forgot password?
          </Link>
        </Stack>
      </AuthCard>
    </Box>
  );
}

function Waiting() {
  return (
    <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
      <CircularProgress aria-label="Loading" />
    </Box>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<Waiting />}>
      <AdminLoginPageContent />
    </Suspense>
  );
}
