import type { Metadata } from 'next';
import Typography from '@mui/material/Typography';
import Muggu from '@/components/ui/Muggu';
import Steps from '@/components/ui/Steps';
import { INSTAGRAM_URL, whatsappUrl } from '@/lib/contact';
import { prisma } from '@/lib/prisma';
import { CUSTOM_ORDER_KINDS, CUSTOM_ORDER_STEPS } from '@/lib/shop';
import CustomOrderForm from './CustomOrderForm';

export const metadata: Metadata = {
  title: 'Custom orders | Raaga Artspace',
  description: 'Ask for a hand-painted piece made for you, or for many pieces as gifts.',
};

interface Props {
  searchParams: Promise<{ kind?: string | string[]; like?: string | string[] }>;
}

export default async function CustomOrdersPage({ searchParams }: Props) {
  const { kind, like } = await searchParams;
  // Product pages link here with ?like=, for something similar to that artwork.
  const artwork =
    typeof like === 'string'
      ? await prisma.artwork.findUnique({
          where: { id: like },
          select: { id: true, title: true, category: true, imageUrl: true },
        })
      : null;
  const firstKind = artwork?.category ?? kind;

  return (
    <>
      <section className="relative overflow-hidden bg-leaf text-rice">
        <Muggu drawing={9} className="absolute -bottom-10 -right-14 h-64 opacity-20 md:h-80" />
        <div className="wrap relative grid gap-x-12 gap-y-4 pb-20 pt-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-end lg:pb-24 lg:pt-10">
          <div>
            <Typography variant="h1">Custom orders</Typography>
            <p className="mt-1 max-w-[30rem] text-[1.0625rem] leading-relaxed">
              One piece made just for you, or many as gifts for a wedding, festival or office.
            </p>
          </div>
          <Steps steps={CUSTOM_ORDER_STEPS} />
        </div>
      </section>

      <div className="wrap relative -mt-15 pb-8 lg:-mt-17 lg:pb-12">
        <CustomOrderForm
          firstKind={CUSTOM_ORDER_KINDS.find((name) => name === firstKind) ?? ''}
          artwork={artwork}
          instagramUrl={INSTAGRAM_URL}
          whatsappUrl={whatsappUrl(process.env.SHOP_WHATSAPP, 'Hello! I would like a custom order.')}
        />
      </div>
    </>
  );
}
