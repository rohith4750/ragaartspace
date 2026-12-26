import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import Dashboard from '@mui/icons-material/Dashboard';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import NextLink from '@/components/ui/NextLink';
import { authOptions } from '@/lib/auth';

export default async function AdminPage() {
  const session = await getServerSession(authOptions);

  // Redirect non-admin or unauthenticated users to login with callback URL
  if (session?.user?.role !== 'ADMIN') {
    redirect(`/admin/login?callbackUrl=${encodeURIComponent('/admin')}`);
  }

  return (
    <Container maxWidth="lg" sx={{ py: 5 }}>
      <AdminPageHeader
        title="Admin"
        text="Welcome! Products, orders, returns and users are all in the dashboard."
      >
        <Button component={NextLink} href="/dashboard" variant="contained" startIcon={<Dashboard />}>
          Open the dashboard
        </Button>
      </AdminPageHeader>
    </Container>
  );
}
