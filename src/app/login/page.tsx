'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { signIn, useSession } from 'next-auth/react';
import { useSearchParams } from 'next/navigation';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import SvgIcon from '@mui/material/SvgIcon';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Muggu from '@/components/ui/Muggu';
import PasswordField from '@/components/ui/PasswordField';
import { safeCallbackPath } from '@/lib/safe-redirect';

function CombinedLoginPageContent() {
  const searchParams = useSearchParams();
  const { data: session, status } = useSession();

  const [activeTab, setActiveTab] = useState<'login' | 'signup'>('login');

  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Status states
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Handle redirect if session is already active
  useEffect(() => {
    if (status === 'authenticated') {
      const callbackUrl = safeCallbackPath(searchParams.get('callbackUrl'));
      if (callbackUrl) {
        window.location.href = callbackUrl;
      } else if (session?.user?.role === 'ADMIN') {
        window.location.href = '/dashboard';
      } else {
        window.location.href = '/';
      }
    }
  }, [status, session, searchParams]);

  // Show spinner while loading OR while already authenticated (redirect pending)
  if (status === 'loading' || status === 'authenticated') return <Waiting />;

  const chooseTab = (tab: 'login' | 'signup') => {
    setActiveTab(tab);
    setErrorMsg('');
    setSuccessMsg('');
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsLoading(true);

    try {
      const res = await signIn('credentials', {
        email,
        password,
        redirect: false,
      });

      if (res?.error) {
        setErrorMsg(res.error || 'Invalid credentials');
        setIsLoading(false);
      } else {
        // Fetch session info immediately to determine the user's role
        const sessionRes = await fetch('/api/auth/session');
        const sessionData = await sessionRes.json();
        
        const callbackUrl = safeCallbackPath(searchParams.get('callbackUrl'));
        if (callbackUrl) {
          window.location.href = callbackUrl;
        } else if (['ADMIN', 'MANAGER', 'STAFF'].includes(sessionData?.user?.role)) {
          window.location.href = '/dashboard';
        } else {
          window.location.href = '/';
        }
      }
    } catch {
      setErrorMsg('Login failed. Please try again.');
      setIsLoading(false);
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setIsLoading(true);

    try {
      const signupRes = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await signupRes.json();

      if (!signupRes.ok) {
        throw new Error(data.error || 'Registration failed');
      }

      setSuccessMsg('Account created successfully! Logging you in...');
      
      // Auto login after signup
      const loginRes = await signIn('credentials', {
        email,
        password,
        redirect: false,
      });

      if (loginRes?.error) {
        setErrorMsg('Sign up succeeded but auto-login failed. Please sign in manually.');
        setActiveTab('login');
        setIsLoading(false);
      } else {
        window.location.href = '/';
      }
    } catch (err) {
      setErrorMsg((err as Error).message || 'Signup failed. Please try again.');
      setIsLoading(false);
    }
  };

  const isLogin = activeTab === 'login';

  return (
    <div className="grid flex-1 md:grid-cols-2">
      <section className="relative flex flex-col justify-center overflow-hidden bg-floor text-rice">
        <Muggu
          drawing={12}
          className="absolute -right-10 -top-2 h-52 text-turmeric opacity-30 md:relative md:right-0 md:top-0 md:mx-auto md:mt-8 md:h-[min(22rem,38vw,40svh)] md:opacity-100 lg:mt-10 short:hidden"
        />
        <div className="relative px-4 pb-5 pt-6 md:px-8 md:pb-10 md:text-center">
          <Typography variant="h1">{isLogin ? 'Welcome back' : 'Welcome'}</Typography>
          <Typography sx={{ maxWidth: '26rem', mx: 'auto', mt: 0.5, fontSize: '1.0625rem' }}>
            {isLogin ? 'Log in to see your orders.' : 'With an account, all your orders are in one place.'}
          </Typography>
        </div>
      </section>

      <section className="flex flex-col justify-center px-4 py-6 md:px-8 md:py-10">
        <Box sx={{ width: '100%', maxWidth: 448, mx: 'auto' }}>
          <Tabs
            value={activeTab}
            onChange={(_, tab) => chooseTab(tab)}
            variant="fullWidth"
            aria-label="Log in or create an account"
          >
            <Tab value="login" label="Log in" />
            <Tab value="signup" label="Create account" />
          </Tabs>

          <Stack
            component="form"
            spacing={2}
            onSubmit={isLogin ? handleLoginSubmit : handleSignupSubmit}
            sx={{ mt: 3 }}
          >
            {errorMsg && <Alert severity="error">{errorMsg}</Alert>}
            {successMsg && (
              <Alert severity="success" role="status">
                {successMsg}
              </Alert>
            )}
            {!isLogin && (
              <TextField
                label="Your name"
                required
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            )}
            <TextField
              label="Email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <PasswordField
              label="Password"
              required
              autoComplete={isLogin ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              helperText={isLogin ? undefined : 'At least 6 characters'}
              slotProps={{ htmlInput: { minLength: isLogin ? undefined : 6 } }}
            />
            {!isLogin && (
              <PasswordField
                label="Password again"
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                slotProps={{ htmlInput: { minLength: 6 } }}
              />
            )}
            <Button type="submit" variant="contained" size="large" loading={isLoading}>
              {isLogin ? 'Log in' : 'Create account'}
            </Button>
          </Stack>

          <Divider sx={{ my: 2 }}>or</Divider>
          <Button
            variant="outlined"
            color="inherit"
            size="large"
            fullWidth
            onClick={() => signIn('google')}
            startIcon={
                <SvgIcon viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M23.5 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.45a5.52 5.52 0 0 1-2.4 3.62v3h3.87c2.27-2.09 3.58-5.17 3.58-8.81z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.96-1.08 7.94-2.91l-3.87-3c-1.08.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.28v3.1A12 12 0 0 0 12 24z"
                  />
                  <path fill="#FBBC05" d="M5.27 14.28a7.2 7.2 0 0 1 0-4.56v-3.1H1.28a12 12 0 0 0 0 10.76z" />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.43-3.43A11.97 11.97 0 0 0 1.28 6.62l3.99 3.1C6.22 6.86 8.87 4.75 12 4.75z"
                  />
                </SvgIcon>
            }
          >
            Continue with Google
          </Button>
        </Box>
      </section>
    </div>
  );
}

function Waiting() {
  return (
    <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '70vh' }}>
      <CircularProgress aria-label="Loading" />
    </Box>
  );
}

export default function CombinedLoginPage() {
  return (
    <Suspense fallback={<Waiting />}>
      <CombinedLoginPageContent />
    </Suspense>
  );
}
