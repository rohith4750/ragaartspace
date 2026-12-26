import ArrowForward from '@mui/icons-material/ArrowForward';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import NextLink from '@/components/ui/NextLink';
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
        <Typography variant="h1" component="h2" id="in-the-shop">
          In the shop now
        </Typography>
        <Button component={NextLink} href="/shop" endIcon={<ArrowForward />} sx={{ px: 1.5 }}>
          See everything
        </Button>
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
