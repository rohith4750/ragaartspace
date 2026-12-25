import { after } from 'next/server';
import { releaseExpiredOrders } from '@/lib/orders';
import { prisma } from '@/lib/prisma';
import { notFound } from 'next/navigation';
import AddToCartButton from './AddToCartButton';
import PincodeChecker from './PincodeChecker';
import ProductGallery from './ProductGallery';
import ArtCard from '@/components/gallery/ArtCard';
import Link from 'next/link';
import { Check, ShieldCheck, Truck, RefreshCw, Sparkles, Star } from 'lucide-react';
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
    description: artwork ? artwork.description : 'View details of our spiritual artworks.',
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

      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 w-full">
        {/* Myntra-style Breadcrumb */}
        <nav className="text-xs text-brand-dark/55 mb-6 flex flex-wrap items-center gap-1.5">
          <Link href="/" className="hover:text-brand-dark">
            Home
          </Link>
          <span>/</span>
          <Link
            href={`/?category=${encodeURIComponent(artwork.category)}`}
            className="hover:text-brand-dark"
          >
            {artwork.category}
          </Link>
          <span>/</span>
          <span className="text-brand-dark font-semibold truncate">{artwork.title}</span>
        </nav>

        {/* On a phone: photos, then price and buying, then the guide. On a computer the
            photos and the guide are on the left. */}
        <div className="grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-[auto_1fr] gap-x-10 gap-y-6 lg:gap-y-8">
          <div className="lg:col-span-7 min-w-0">
            <ProductGallery photos={photos} title={artwork.title} />
          </div>

          {/* Right: Myntra-style Product Details & Purchase Panel */}
          <div className="lg:col-span-5 lg:row-span-2 space-y-6">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-xs font-bold uppercase tracking-widest text-brand-accent">
                  Raaga Artspace
                </span>
                <span className="inline-flex items-center gap-1 bg-brand-light border border-[#EAE3DB] px-2.5 py-0.5 rounded text-xs font-bold text-brand-dark">
                  4.9 <Star className="w-3 h-3 fill-brand-accent text-brand-accent" />
                  <span className="text-brand-dark/45 font-normal">| Authentic</span>
                </span>
              </div>

              <h1 className="font-serif text-2xl md:text-3xl text-brand-dark mb-1">
                {artwork.title}
              </h1>
              <p className="text-xs text-brand-dark/60 mb-4">
                {artwork.category} Collection &bull; {artwork.dimensions}
              </p>

              <div className="border-t border-[#EAE3DB] pt-4 pb-2">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-serif text-2xl md:text-3xl font-bold text-brand-dark">
                    ₹{artwork.price.toLocaleString('en-IN')}
                  </span>
                  <span className="text-xs font-semibold text-brand-accent">
                    inclusive of all taxes
                  </span>
                </div>
              </div>
            </div>

            {/* Low Stock Warning */}
            {artwork.stock < 5 && artwork.stock > 0 && (
              <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 px-3.5 py-2.5 rounded-lg flex items-center gap-2 font-medium">
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                <span>Hurry! Only {artwork.stock} left in stock.</span>
              </div>
            )}

            {/* Size, Options, Quantity, Add to Bag + Wishlist */}
            <AddToCartButton artwork={serializableArtwork} />

            <p className="text-xs text-brand-dark/70">
              Want another size, colour or design?{' '}
              <Link
                href={`/custom-orders?like=${artwork.id}`}
                className="font-semibold text-brand-accent hover:underline"
              >
                Ask for a custom order
              </Link>
            </p>

            {/* Delivery Pincode Checker */}
            <PincodeChecker shopState={process.env.SHOP_STATE} />

            {/* Product Details & Specifications */}
            <div className="border-t border-[#EAE3DB] pt-5 space-y-4">
              <h3 className="font-bold text-xs tracking-widest text-brand-dark uppercase">
                Product Details
              </h3>
              <p className="text-xs md:text-sm text-brand-dark/75 leading-relaxed whitespace-pre-line">
                {artwork.description}
              </p>

              {boxContents.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold text-brand-dark">In the box</h4>
                  <ul className="space-y-1.5 text-xs md:text-sm text-brand-dark/75">
                    {boxContents.map((line) => (
                      <li key={line} className="flex items-start gap-2">
                        <Check className="w-4 h-4 shrink-0 text-brand-accent" />
                        {line}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 bg-brand-light p-4 rounded-xl text-xs border border-[#EAE3DB]">
                <div>
                  <span className="text-brand-dark/50 block">Size</span>
                  <span className="font-semibold text-brand-dark">{artwork.dimensions}</span>
                </div>
                {artwork.material && (
                  <div>
                    <span className="text-brand-dark/50 block">Material</span>
                    <span className="font-semibold text-brand-dark">{artwork.material}</span>
                  </div>
                )}
                <div>
                  <span className="text-brand-dark/50 block">Craftsmanship</span>
                  <span className="font-semibold text-brand-accent flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" /> Authentic Art
                  </span>
                </div>
                <div>
                  <span className="text-brand-dark/50 block">Category</span>
                  <span className="font-semibold text-brand-dark">{artwork.category}</span>
                </div>
              </div>
            </div>

            {/* Trust Badges */}
            <div className="grid grid-cols-3 gap-2 pt-4 text-[10px] text-brand-dark/65 text-center border-t border-[#EAE3DB]">
              <div className="flex flex-col items-center space-y-1">
                <Truck className="w-4 h-4 text-brand-accent" />
                <span>Free Safe Shipping</span>
              </div>
              <div className="flex flex-col items-center space-y-1">
                <ShieldCheck className="w-4 h-4 text-brand-accent" />
                <span>100% Original</span>
              </div>
              <div className="flex flex-col items-center space-y-1">
                <RefreshCw className="w-4 h-4 text-brand-accent" />
                <span>Secure Checkout</span>
              </div>
            </div>
          </div>

          {zenGuide && (
            <div className="lg:col-span-7 self-start bg-brand-card border border-[#EAE3DB] rounded-2xl p-6 md:p-8 space-y-6 shadow-2xs">
              <div className="border-b border-[#F8F4EF] pb-4">
                <h2 className="font-serif text-xl md:text-2xl text-brand-dark">
                  Mindful Resonance Guide
                </h2>
                <p className="text-xs text-brand-dark/50 mt-1">
                  Understanding the energy and purpose of this canvas
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs leading-relaxed text-brand-dark/75">
                <div className="space-y-1.5">
                  <h4 className="font-serif font-semibold text-brand-dark text-sm">
                    Spiritual Vibration
                  </h4>
                  <p>{zenGuide.resonance}</p>
                </div>

                <div className="space-y-1.5">
                  <h4 className="font-serif font-semibold text-brand-dark text-sm">
                    Sanctuary Placement
                  </h4>
                  <p>{zenGuide.placement}</p>
                </div>
              </div>

              <div className="bg-brand-light border border-[#EAE3DB]/50 rounded-xl p-4 space-y-1.5">
                <h4 className="font-serif font-semibold text-brand-dark text-xs flex items-center gap-1.5 uppercase tracking-wide">
                  <Sparkles className="w-3.5 h-3.5 text-brand-accent" />
                  Meditation Practice
                </h4>
                <p className="text-brand-dark/70 leading-relaxed font-sans text-xs italic">
                  &ldquo;{zenGuide.meditation}&rdquo;
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Similar Artworks Section */}
        {sortedSimilar.length > 0 && (
          <section className="mt-16 pt-10 border-t border-[#EAE3DB]">
            <div className="flex items-baseline justify-between mb-6">
              <h2 className="font-serif text-xl md:text-2xl text-brand-dark uppercase tracking-wide">
                You May Also Like
              </h2>
              <Link
                href="/"
                className="text-xs font-bold uppercase tracking-wider text-brand-accent hover:underline"
              >
                View All
              </Link>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
              {sortedSimilar.map((sim) => (
                <ArtCard key={sim.id} artwork={sim} />
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
