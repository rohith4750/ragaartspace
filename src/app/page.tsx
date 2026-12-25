import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Noto_Serif_Telugu } from 'next/font/google';
import { redirect } from 'next/navigation';
import CustomOrders from '@/components/home/CustomOrders';
import Doorstep from '@/components/home/Doorstep';
import GoodToKnow from '@/components/home/GoodToKnow';
import HowItIsMade from '@/components/home/HowItIsMade';
import NewInShop from '@/components/home/NewInShop';
import WhatWeMake from '@/components/home/WhatWeMake';
import Gadapa from '@/components/ui/Gadapa';
import styles from '@/components/home/home.module.css';

// Only one line is in this font, so the page does not wait for it.
const telugu = Noto_Serif_Telugu({ variable: '--font-telugu', weight: '700', preload: false });

const title = 'Raaga Artspace | Hand-painted Telugu art for your home';
const description =
  'Hand-painted trays, Little Ganeshas, frames and paintings. Buy one that is ready, or ask us to paint your idea. Free delivery in India.';

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, siteName: 'Raaga Artspace', type: 'website' },
};

interface Props {
  searchParams: Promise<{ search?: string | string[]; category?: string | string[] }>;
}

export default async function Home({ searchParams }: Props) {
  // The shop used to be on this page, so older links to a category or a search still come here.
  const { search, category } = await searchParams;
  if (search || category) {
    const filters = new URLSearchParams();
    if (search) filters.set('search', String(search));
    if (category) filters.set('category', String(category));
    redirect(`/shop?${filters}`);
  }

  return (
    <div className={telugu.variable}>
      <Doorstep />
      <Gadapa />
      <WhatWeMake />
      <Suspense>
        <NewInShop />
      </Suspense>
      <HowItIsMade />
      <div className={styles.halves}>
        <CustomOrders />
        <GoodToKnow />
      </div>
    </div>
  );
}
