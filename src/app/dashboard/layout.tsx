import React from 'react';
import { getServerSession } from 'next-auth';
import WarningAmber from '@mui/icons-material/WarningAmber';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Typography from '@mui/material/Typography';
import DashboardShell from '@/components/admin/DashboardShell';
import AdminTheme from '@/components/providers/AdminTheme';
import NextLink from '@/components/ui/NextLink';
import { authOptions } from '@/lib/auth';
import { hasRole, TEAM } from '@/lib/roles';
import { IS_ADMIN_ONLY } from '@/lib/site';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminTheme>
      <Protected>{children}</Protected>
    </AdminTheme>
  );
}

/** Shows the dashboard only to the team. */
async function Protected({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);

  // If not logged in, render child login screen cleanly without the dashboard sidebar
  if (!session) {
    return <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>{children}</Box>;
  }

  const userRole = session.user?.role ?? '';

  // Protect against non-internal accounts attempting direct navigation
  if (!hasRole(userRole, TEAM)) {
    return (
      <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', p: 3 }}>
        <Card sx={{ maxWidth: 440, p: 4, textAlign: 'center' }}>
          <WarningAmber color="error" sx={{ fontSize: 56 }} />
          <Typography variant="h5" component="h1" sx={{ mt: 1 }}>
            Access denied
          </Typography>
          <Typography sx={{ color: 'text.secondary', my: 2, overflowWrap: 'anywhere' }}>
            Your account ({session.user?.email}) does not have permission to open the dashboard.
          </Typography>
          <Button component={NextLink} href={IS_ADMIN_ONLY ? '/admin/login' : '/'} variant="contained">
            {IS_ADMIN_ONLY ? 'Use another account' : 'Back to the shop'}
          </Button>
        </Card>
      </Box>
    );
  }

  return (
    <DashboardShell
      user={{ name: session.user?.name || 'Raaga Admin', email: session.user?.email ?? '', role: userRole }}
    >
      {children}
    </DashboardShell>
  );
}
