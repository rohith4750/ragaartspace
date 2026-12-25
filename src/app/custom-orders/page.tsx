import type { Metadata } from 'next';
import { INSTAGRAM_URL, whatsappUrl } from '@/lib/contact';
import { prisma } from '@/lib/prisma';
import { CUSTOM_ORDER_KINDS } from '@/lib/shop';
import CustomOrderForm from './CustomOrderForm';

export const metadata: Metadata = {
  title: 'Custom Orders | Raaga Artspace',
  description: 'Ask for a hand-painted piece made for you, or for many pieces as gifts.',
};

interface Props {
  searchParams: Promise<{ kind?: string | string[]; like?: string | string[] }>;
}

const STEPS = [
  'Tell us your idea. Photos help.',
  'We reply with a price and a date.',
  'You say yes, and we start painting.',
];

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
    <div className="max-w-3xl mx-auto px-4 md:px-8 py-10 md:py-14 w-full space-y-8">
      <div className="space-y-3">
        <h1 className="font-serif text-3xl md:text-4xl text-brand-dark">Custom Orders</h1>
        <p className="text-sm text-brand-dark/70 leading-relaxed max-w-xl">
          One piece made just for you, or many as gifts for a wedding, festival or office.
        </p>
        <ol className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          {STEPS.map((step, i) => (
            <li
              key={step}
              className="flex items-center gap-3 bg-brand-light border border-[#EAE3DB] rounded-xl p-4 text-sm text-brand-dark/80"
            >
              <span className="w-7 h-7 shrink-0 rounded-full bg-brand-accent text-white text-xs font-bold flex items-center justify-center">
                {i + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
      </div>

      <CustomOrderForm
        firstKind={CUSTOM_ORDER_KINDS.find((name) => name === firstKind) ?? ''}
        artwork={artwork}
        instagramUrl={INSTAGRAM_URL}
        whatsappUrl={whatsappUrl(process.env.SHOP_WHATSAPP, 'Hello! I would like a custom order.')}
      />
    </div>
  );
}
