import type { Metadata } from 'next';
import ResetPasswordForm from './ResetPasswordForm';

// Keeps the secret in the link from being passed on to other sites.
export const metadata: Metadata = {
  title: 'Choose a new password | Raaga Artspace',
  referrer: 'no-referrer',
};

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { token } = await searchParams;
  return <ResetPasswordForm token={typeof token === 'string' ? token : ''} />;
}
