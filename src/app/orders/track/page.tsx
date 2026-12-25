import type { Metadata } from 'next';
import TrackOrderForm from './TrackOrderForm';

export const metadata: Metadata = { title: 'Track Your Order | Raaga Artspace' };

interface Props {
  searchParams: Promise<{ order?: string | string[] }>;
}

export default async function TrackOrderPage({ searchParams }: Props) {
  const { order } = await searchParams;
  return <TrackOrderForm initialNumber={typeof order === 'string' ? order : ''} />;
}
