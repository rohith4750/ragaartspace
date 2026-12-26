import Image from 'next/image';
import ArrowForward from '@mui/icons-material/ArrowForward';
import CardActionArea from '@mui/material/CardActionArea';
import Typography from '@mui/material/Typography';
import NextLink from '@/components/ui/NextLink';
import { CATEGORY_LOOK } from '@/components/gallery/category-look';
import { CATEGORIES, CATEGORY_TEXT, categoryUrl, type Category } from '@/lib/shop';
import TrayWall from './TrayWall';
import styles from './home.module.css';

const PHOTO_ALT: Partial<Record<Category, string>> = {
  'Little Ganesha': 'A small white and gold Ganesha in a hand',
  Frames: 'A framed Hanuman held up in a garden',
  Paintings: 'A red and white lotus mandala with a brush',
};

export default function WhatWeMake() {
  const [trays, ...others] = CATEGORIES;

  return (
    <section aria-labelledby="what-we-make">
      <div className="wrap flex flex-wrap items-baseline justify-between gap-x-10 gap-y-1 py-6 lg:py-9">
        <Typography variant="h1" component="h2" id="what-we-make">
          What we make
        </Typography>
        <Typography sx={{ fontSize: '1.0625rem' }}>For your wall, your shelf or a gift.</Typography>
      </div>
      <div className={styles.quilt}>
        <div className="flex flex-col">
          <TrayWall />
          <CardActionArea component={NextLink} href={categoryUrl(trays)} className={`group ${styles.patch} ${CATEGORY_LOOK[trays].color}`}>
            <PatchText name={trays} />
          </CardActionArea>
        </div>
        <div className={styles.patches}>
          {others.map((name) => (
            <CardActionArea
              component={NextLink}
              key={name}
              href={categoryUrl(name)}
              className={`group ${styles.patch} ${CATEGORY_LOOK[name].color}`}
            >
              <PatchText name={name} />
              <span className={styles.patchPhoto}>
                <Image
                  src={CATEGORY_LOOK[name].photo}
                  alt={PHOTO_ALT[name] ?? ''}
                  sizes="(min-width: 44rem) 14rem, 8rem"
                />
              </span>
            </CardActionArea>
          ))}
        </div>
      </div>
    </section>
  );
}

function PatchText({ name }: { name: Category }) {
  return (
    <span className="block flex-1">
      <Typography variant="h3" className="text-[1.6rem] lg:text-[2.1rem]">
        {name}
      </Typography>
      <span className="mt-2 block max-w-[24rem] leading-snug">{CATEGORY_TEXT[name]}</span>
      <span className="mt-2 inline-flex items-center gap-2 font-semibold">
        See all
        <ArrowForward fontSize="small" className="transition-transform group-hover:translate-x-1.5" aria-hidden="true" />
      </span>
    </span>
  );
}
