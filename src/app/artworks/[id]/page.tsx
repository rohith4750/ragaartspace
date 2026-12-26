import React from 'react';
import { after } from 'next/server';
import { releaseExpiredOrders } from '@/lib/orders';
import { prisma } from '@/lib/prisma';
import { categoryUrl, DELIVERY_DAYS, RETURN_WINDOW_DAYS } from '@/lib/shop';
import { formatRupees } from '@/lib/money';
import { notFound } from 'next/navigation';
import AddToCartButton from './AddToCartButton';
import PincodeChecker from './PincodeChecker';
import ProductGallery from './ProductGallery';
import ArtCard from '@/components/gallery/ArtCard';
import NextLink from '@/components/ui/NextLink';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CheckIcon from '@mui/icons-material/Check';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import Accordion from '@mui/material/Accordion';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';
import Breadcrumbs from '@mui/material/Breadcrumbs';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import MuiLink from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const artwork = await prisma.artwork.findUnique({ where: { id } });

  return {
    title: artwork ? `${artwork.title} | Raaga Artspace` : 'Artwork Details | Raaga Artspace',
    description: artwork ? artwork.description : 'Hand-painted art from Raaga Artspace.',
    // What WhatsApp and Instagram show for a link to this product.
    openGraph: artwork
      ? { title: artwork.title, description: artwork.description, images: [artwork.imageUrl] }
      : undefined,
  };
}

/** A short guide for calm paintings. Nothing for trays, idols and frames, or if no text fits. */
const getZenGuide = (artwork: { category: string; title: string; description: string }) => {
  if (artwork.category !== 'Paintings') return null;
  const words = `${artwork.title} ${artwork.description}`.toLowerCase();
  if (words.includes('mandala')) {
    return {
      resonance:
        'Featuring sacred geometry and radial symmetry, this Mandala canvas acts as a visual anchor, drawing scattered thoughts back into a single point of absolute stillness.',
      placement:
        'Place at eye level in study rooms, home offices, or meditation rooms to improve focus and attention.',
      meditation:
        'Trace the circles from the outermost boundary inwards to the center point with your eyes. Let your breathing match this inward journey, slowing down as you reach the center.',
    };
  } else if (words.includes('spiritual')) {
    return {
      resonance:
        'This spiritual canvas visualizes ancient celestial energy, designed to elevate consciousness, encourage daily devotion, and bring divine peace into your space.',
      placement:
        'Best placed in east-facing rooms to welcome morning sun and energy, or in a dedicated altar / quiet corner.',
      meditation:
        'Sit comfortably, focus your eyes on the center of the image, and inhale deeply for 4 seconds, holding for 4 seconds, and releasing for 4 seconds. Focus on the feeling of infinite expanse.',
    };
  } else if (words.includes('zen') || words.includes('minimal')) {
    return {
      resonance:
        'Rooted in Zen minimalism, this artwork encourages quietude, reminding us of the elegance of space, balance, and simplicity in a complex world.',
      placement:
        'Perfect for bedrooms, reading nooks, or transition spaces like corridors to cultivate a sense of decompression.',
      meditation:
        'Observe the negative space and simple lines. Let your mind become as empty and uncluttered as the canvas. Practice silent awareness for 5 minutes.',
    };
  }
  return null;
};

export default async function ArtworkPage({ params }: Props) {
  const { id } = await params;
  const artwork = await prisma.artwork.findUnique({
    where: { id },
  });

  if (!artwork) {
    notFound();
  }

  // Put artworks from abandoned checkouts back on sale.
  after(() => releaseExpiredOrders());

  // Fetch similar artworks (same category first, excluding current)
  const similarRaw = await prisma.artwork.findMany({
    where: { id: { not: artwork.id } },
    orderBy: { createdAt: 'desc' },
    take: 8,
  });

  const sortedSimilar = [...similarRaw]
    .sort((a, b) => {
      const aMatch = a.category.toLowerCase() === artwork.category.toLowerCase() ? 0 : 1;
      const bMatch = b.category.toLowerCase() === artwork.category.toLowerCase() ? 0 : 1;
      return aMatch - bMatch;
    })
    .slice(0, 4)
    .map((item) => ({
      ...item,
      createdAt: item.createdAt.toISOString(),
    }));

  const serializableArtwork = {
    ...artwork,
    createdAt: artwork.createdAt.toISOString(),
  };

  const photos = [artwork.imageUrl, ...artwork.images];
  const boxContents = artwork.boxContents.split('\n').filter((line) => line.trim());
  const zenGuide = getZenGuide(artwork);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: artwork.title,
    image: photos,
    description: artwork.description,
    sku: artwork.id,
    offers: {
      '@type': 'Offer',
      price: artwork.price,
      priceCurrency: 'INR',
      availability:
        artwork.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
    brand: {
      '@type': 'Brand',
      name: 'Raaga Artspace',
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="wrap pb-8 pt-2 lg:pb-12 lg:pt-5">
        <Breadcrumbs aria-label="Breadcrumb">
          <MuiLink component={NextLink} href="/shop" color="inherit" underline="hover" sx={{ display: 'block', py: 1.25 }}>
            Shop
          </MuiLink>
          <MuiLink
            component={NextLink}
            href={categoryUrl(artwork.category)}
            color="inherit"
            underline="hover"
            sx={{ display: 'block', py: 1.25 }}
          >
            {artwork.category}
          </MuiLink>
        </Breadcrumbs>

        {/* Next to the text, the photo is a square that fits on the screen, and it stays in view. */}
        <div className="mt-1 grid gap-x-8 gap-y-4 md:grid-cols-[min(50%,40rem,max(18rem,100svh-var(--bar)-9rem))_minmax(0,1fr)] lg:gap-x-12">
          <div className="min-w-0 md:sticky md:top-[calc(var(--bar)+1.25rem)] md:self-start">
            <ProductGallery id={artwork.id} photos={photos} title={artwork.title} />
          </div>

          <div className="min-w-0">
            <Typography variant="h1">{artwork.title}</Typography>
            <Typography color="textSecondary" sx={{ mt: 0.5 }}>
              {[artwork.dimensions, artwork.material].filter(Boolean).join(', ')}
            </Typography>
            <p className="mt-2 flex flex-wrap items-baseline gap-x-3">
              <span className="text-[2rem] font-bold leading-tight">{formatRupees(artwork.price)}</span>
              <span className="text-ink/75">Includes all taxes. Free delivery in India.</span>
            </p>
            {artwork.stock > 0 && artwork.stock < 5 && (
              <Chip color="secondary" label={`Only ${artwork.stock} left`} sx={{ mt: 1 }} />
            )}

            <AddToCartButton artwork={serializableArtwork} />

            <p className="mt-4">
              Want another size, colour or design?{' '}
              <MuiLink component={NextLink} href={`/custom-orders?like=${artwork.id}`} sx={{ fontWeight: 600 }}>
                Ask for a custom order
              </MuiLink>
            </p>

            <PincodeChecker shopState={process.env.SHOP_STATE} />

            <div className="mt-5 border-y border-edge">
              {artwork.description && (
                <Fold title="About this piece" isOpen>
                  <p className="whitespace-pre-line leading-relaxed">{artwork.description}</p>
                </Fold>
              )}
              {boxContents.length > 0 && (
                <Fold title="In the box" isOpen>
                  <ul className="space-y-1">
                    {boxContents.map((line) => (
                      <li key={line} className="flex items-start gap-2">
                        <CheckIcon fontSize="small" color="success" sx={{ mt: 0.25 }} />
                        {line}
                      </li>
                    ))}
                  </ul>
                </Fold>
              )}
              <Fold title="Delivery and returns">
                <p className="leading-relaxed">
                  Delivery takes {DELIVERY_DAYS.sameState[0]} to {DELIVERY_DAYS.remote[1]} days, and it is
                  free. Not happy? Ask for a return within {RETURN_WINDOW_DAYS} days of delivery.
                </p>
              </Fold>
              {zenGuide && (
                <Fold title="Mindful resonance guide">
                  <dl className="space-y-3 leading-relaxed">
                    {[
                      ['Spiritual vibration', zenGuide.resonance],
                      ['Where to hang it', zenGuide.placement],
                      ['Meditation practice', zenGuide.meditation],
                    ].map(([name, text]) => (
                      <div key={name}>
                        <dt className="font-semibold">{name}</dt>
                        <dd>{text}</dd>
                      </div>
                    ))}
                  </dl>
                </Fold>
              )}
            </div>
          </div>
        </div>
      </div>

      {sortedSimilar.length > 0 && (
        <section aria-labelledby="also-like" className="bg-white py-7 lg:py-10">
          <div className="wrap mb-4 flex flex-wrap items-center justify-between gap-x-8 lg:mb-6">
            <Typography id="also-like" variant="h1" component="h2">
              You may also like
            </Typography>
            <Button component={NextLink} href="/shop" endIcon={<ArrowForwardIcon />}>
              See everything
            </Button>
          </div>
          <ul className="row-scroll mx-auto max-w-[84rem] gap-3 scroll-px-4 px-4 md:grid md:grid-cols-4 md:gap-5 md:px-6 lg:gap-6 lg:px-8">
            {sortedSimilar.map((similar) => (
              <li key={similar.id} className="w-[44vw] min-w-0 max-w-[13rem] md:w-auto md:max-w-none">
                {/* Without this, every photo of the shop would fly down here. */}
                <ArtCard artwork={similar} canFly={false} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

/** A part of the page that opens and closes. */
function Fold({ title, isOpen, children }: { title: string; isOpen?: boolean; children: React.ReactNode }) {
  return (
    <Accordion
      defaultExpanded={isOpen}
      sx={{ bgcolor: 'transparent', '&:not(:last-of-type)': { borderBottom: 1, borderColor: 'divider' } }}
    >
      <AccordionSummary
        expandIcon={<ExpandMoreIcon />}
        sx={{ px: 0, minHeight: 52, fontSize: '1.0625rem', fontWeight: 700 }}
      >
        {title}
      </AccordionSummary>
      <AccordionDetails sx={{ px: 0, pt: 0 }}>{children}</AccordionDetails>
    </Accordion>
  );
}
