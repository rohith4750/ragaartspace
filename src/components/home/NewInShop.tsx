import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import ArtCard from '@/components/gallery/ArtCard';
import { prisma } from '@/lib/prisma';

/** The newest pieces that can be bought right now. Shows nothing when there are none. */
export default async function NewInShop() {
  const artworks = await prisma.artwork
    .findMany({ where: { stock: { gt: 0 } }, orderBy: { createdAt: 'desc' }, take: 4 })
    .catch((error) => {
      // The rest of the page does not need the database.
      console.error('Error fetching the newest artworks:', error);
      return [];
    });
  if (artworks.length === 0) return null;

  return (
    <section aria-labelledby="in-the-shop" className="bg-white py-7 lg:py-10">
      <div className="wrap mb-4 flex flex-wrap items-center justify-between gap-x-8 lg:mb-6">
        <h2 id="in-the-shop" className="title">
          In the shop now
        </h2>
        <Link href="/shop" className="link group inline-flex min-h-11 items-center gap-2">
          See everything
          <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1.5" aria-hidden="true" />
        </Link>
      </div>
      <ul className="row-scroll mx-auto max-w-[84rem] gap-3 scroll-px-4 px-4 md:grid md:grid-cols-4 md:gap-5 md:px-6 lg:gap-6 lg:px-8">
        {artworks.map((artwork) => (
          <li key={artwork.id} className="w-[44vw] min-w-0 max-w-[13rem] md:w-auto md:max-w-none">
            <ArtCard artwork={artwork} />
          </li>
        ))}
      </ul>
    </section>
  );
}
