'use client';

import React, { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import CalendarMonth from '@mui/icons-material/CalendarMonth';
import MailOutlined from '@mui/icons-material/MailOutlined';
import Person from '@mui/icons-material/Person';
import Shield from '@mui/icons-material/Shield';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import { useNotify } from '@/components/providers/NotifyProvider';
import PasswordField from '@/components/ui/PasswordField';

export default function ProfilePage() {
  const { data: session } = useSession();
  const notify = useNotify();

  const [profile, setProfile] = useState<{
    id: string;
    name: string;
    email: string;
    role: string;
    createdAt: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  // Password form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    async function fetchProfile() {
      try {
        const res = await fetch('/api/profile');
        if (res.ok) {
          const data = await res.json();
          setProfile(data);
        }
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    }
    fetchProfile();
  }, []);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (newPassword.length < 6) {
      setErrorMsg('New password must be at least 6 characters');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg('New passwords do not match');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Failed to update password');
      } else {
        notify('Password changed successfully!');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } catch {
      setErrorMsg('Something went wrong. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '50vh' }}>
        <CircularProgress aria-label="Loading" />
      </Box>
    );
  }

  const name = profile?.name || session?.user?.name;
  const initials = (name || 'A')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const facts = [
    { label: 'Name', icon: <Person />, value: name || '—' },
    { label: 'Email', icon: <MailOutlined />, value: profile?.email || session?.user?.email || '—' },
    {
      label: 'Role',
      icon: <Shield />,
      value: <Chip size="small" color="primary" label={profile?.role || session?.user?.role || '—'} />,
    },
    {
      label: 'Member since',
      icon: <CalendarMonth />,
      value: profile?.createdAt
        ? new Date(profile.createdAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })
        : '—',
    },
  ];

  const isTooShort = newPassword !== '' && newPassword.length < 6;
  const isDifferent = confirmPassword !== '' && newPassword !== confirmPassword;

  return (
    <>
      <AdminPageHeader title="Profile" text="Your account details and password." />

      <Stack spacing={2}>
        <Card>
          <Box sx={{ height: 96, background: 'linear-gradient(90deg, var(--floor), var(--kumkum), var(--turmeric))' }} />
          <CardContent sx={{ px: 2, pb: 2 }}>
            <Avatar
              sx={{
                width: 84,
                height: 84,
                mt: -7,
                mb: 3,
                border: '4px solid #fff',
                bgcolor: 'secondary.main',
                color: 'secondary.contrastText',
                fontSize: '1.75rem',
                fontWeight: 700,
              }}
            >
              {initials}
            </Avatar>
            <Grid container spacing={2}>
              {facts.map(({ label, icon, value }) => (
                <Grid key={label} size={{ xs: 12, sm: 6 }}>
                  <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                    <Avatar variant="rounded" sx={{ bgcolor: 'var(--rice)', color: 'primary.main' }}>
                      {icon}
                    </Avatar>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                        {label}
                      </Typography>
                      <Typography component="div" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>
                        {value}
                      </Typography>
                    </Box>
                  </Stack>
                </Grid>
              ))}
            </Grid>
          </CardContent>
        </Card>

        <Card>
          <CardContent sx={{ p: 2 }}>
            <Typography variant="h5" component="h2" sx={{ mb: 2 }}>
              Change password
            </Typography>
            <Stack component="form" spacing={2} onSubmit={handleChangePassword} sx={{ maxWidth: 448 }}>
              {errorMsg && <Alert severity="error">{errorMsg}</Alert>}
              <PasswordField
                label="Current password"
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
              <PasswordField
                label="New password"
                required
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                error={isTooShort}
                helperText="At least 6 characters"
              />
              <PasswordField
                label="New password again"
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                error={isDifferent}
                helperText={isDifferent ? 'This is not the same password.' : undefined}
              />
              <Button type="submit" variant="contained" loading={isSubmitting} sx={{ alignSelf: 'flex-start' }}>
                Update password
              </Button>
            </Stack>
          </CardContent>
        </Card>
      </Stack>
    </>
  );
}
