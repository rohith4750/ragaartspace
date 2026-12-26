import type { Metadata } from 'next';
import Image from 'next/image';
import Button from '@mui/material/Button';
import MuiLink from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import frame from '@/components/home/photos/frame.webp';
import ganesha from '@/components/home/photos/ganesha.webp';
import packed from '@/components/home/photos/packed.webp';
import tenFrames from '@/components/home/photos/ten-frames.webp';
import parrots from '@/components/home/photos/tray-parrot.webp';
import dancer from '@/components/home/photos/tray-dancer.webp';
import garden from '@/components/home/photos/tray-garden.webp';
import Muggu from '@/components/ui/Muggu';
import NextLink from '@/components/ui/NextLink';
import { INSTAGRAM_URL } from '@/lib/contact';
import { categoryUrl } from '@/lib/shop';

export const metadata: Metadata = {
  title: 'Our story | Raaga Artspace',
  description: 'A small art studio that paints old-school Telugu charm onto trays, frames and little Ganeshas.',
};

const CHAPTERS = [
  {
    title: 'Trays with Telugu charm',
    text: 'Our Chitra Charm trays carry traditional Telugu designs, such as a dancer, a parrot or a muggu. Hang one on a wall, or stand it on a shelf.',
    link: { href: categoryUrl('Chitra Charm'), label: 'See the trays' },
    photo: parrots,
  },
  {
    title: 'A Ganesha in your palm',
    text: 'We cast every Little Ganesha ourselves and paint it by hand. Would you like to paint your own? Then take the kit.',
    link: { href: categoryUrl('Little Ganesha'), label: 'See Little Ganesha' },
    photo: ganesha,
  },
  {
    title: 'Pieces made for one person',
    text: 'Tell us your idea, and we paint it. One customer asked for ten frames that belong together, so we painted ten.',
    link: { href: '/custom-orders', label: 'Tell us your idea' },
    photo: tenFrames,
  },
];

export default function StoryPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-turmeric">
        <Muggu drawing={21} className="absolute -bottom-16 -right-16 h-72 text-kumkum opacity-35 lg:-right-10 lg:h-96" />
        <div className="wrap relative grid items-center gap-x-12 gap-y-5 py-6 md:grid-cols-[minmax(0,1fr)_auto] lg:py-10">
          <div>
            <Typography variant="h1">Our story</Typography>
            <p className="mt-2 max-w-[34rem] text-lg leading-relaxed lg:text-xl lg:leading-relaxed">
              In music, a raaga sets a mood. We want our paint to do the same. We are a small studio, and
              we paint old-school Telugu charm onto trays, frames and little Ganeshas. All of it by hand.
            </p>
          </div>
          <div className="flex justify-center gap-3 lg:gap-4" aria-hidden="true">
            {[dancer, frame, garden].map((photo, i) => (
              <Image
                key={photo.src}
                src={photo}
                alt=""
                sizes="(min-width: 64rem) 10rem, 7rem"
                loading="eager"
                className={`pop h-40 w-26 rounded-full object-cover shadow-xl lg:h-60 lg:w-38 ${i === 1 ? 'translate-y-4' : ''}`}
                style={{ animationDelay: `${i * 120}ms` }}
              />
            ))}
          </div>
        </div>
      </section>

      <section className="wrap py-7 lg:py-12">
        <ul className="grid gap-x-8 gap-y-6 md:grid-cols-3">
          {CHAPTERS.map(({ title, text, link, photo }) => (
            <li key={title} className="rise flex items-center gap-4 md:flex-col md:items-start lg:flex-row lg:items-center lg:gap-5">
              <Image
                src={photo}
                alt=""
                sizes="9rem"
                className="h-40 w-26 shrink-0 rounded-full object-cover lg:h-52 lg:w-34"
              />
              <div>
                <Typography variant="h3" component="h2">
                  {title}
                </Typography>
                <p className="mt-1 leading-relaxed">{text}</p>
                <MuiLink component={NextLink} href={link.href} sx={{ display: 'inline-block', py: 1, fontWeight: 600 }}>
                  {link.label}
                </MuiLink>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-leaf text-rice [--focus:var(--turmeric)]">
        <div className="wrap grid items-center gap-x-12 gap-y-5 py-7 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:py-10">
          <Image
            src={packed}
            alt="Parcels from Raaga Artspace, packed and ready to go"
            sizes="(min-width: 44rem) 45vw, 100vw"
            className="rise h-52 w-full rounded-[2rem] object-cover md:h-72"
          />
          <div className="rise">
            <Typography variant="h1" component="h2">
              Packed by the same hands
            </Typography>
            <p className="mt-2 max-w-[34rem] text-[1.0625rem] leading-relaxed">
              We also wrap every order ourselves and stamp our name on it. You can watch us do it in our
              videos. More than 3,900 people follow our work on{' '}
              <MuiLink
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                color="secondary"
                sx={{ fontWeight: 600 }}
              >
                Instagram
              </MuiLink>
              .
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Button component={NextLink} href="/shop" variant="contained" color="secondary">
                Go to the shop
              </Button>
              <Button component={NextLink} href="/blog" variant="outlined" color="inherit">
                Watch the videos
              </Button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
